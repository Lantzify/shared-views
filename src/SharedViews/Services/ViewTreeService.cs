using Microsoft.Extensions.Logging;
using SharedViews.Helpers;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Api.Management.Services.FileSystem;
using Umbraco.Cms.Api.Management.ViewModels.FileSystem;
using Umbraco.Cms.Api.Management.ViewModels.Tree;
using Umbraco.Cms.Core.IO;

namespace SharedViews.Services;

internal sealed class ViewTreeService : FileSystemTreeServiceBase, IViewTreeService
{
	private readonly IFileSystem _viewsFileSystem;
	private readonly ILogger<ViewTreeService> _logger;

	public ViewTreeService(FileSystems fileSystems, ILogger<ViewTreeService> logger)
	{
		_viewsFileSystem = fileSystems.MvcViewsFileSystem ??
			throw new ArgumentException("Missing MVC views file system", nameof(fileSystems));
		_logger = logger;
	}

	protected override IFileSystem FileSystem => _viewsFileSystem;

	public bool IsVisible(string path) => Visible(path) is not null;

	public string? ResolveFile(string path) => Find(path) is { IsFolder: false } found ? Join(found.Names) : null;

	public string? ResolveFolder(string path) => Find(path) is { IsFolder: true } found && found.Names.Length > 0 ? Join(found.Names) : null;

	public FileSystemTreeItemPresentationModel? GetItem(string path) =>
		Find(path) is { } found && Shown(found) ? Map(Join(found.Names), found.IsFolder) : null;

	public override string[] GetDirectories(string path) =>
		Find(path) is { IsFolder: true } found ? Directories(Join(found.Names)).OrderBy(d => d).ToArray() : [];

	public override string[] GetFiles(string path) =>
		Find(path) is { IsFolder: true } found ? Files(Join(found.Names)).OrderBy(f => f).ToArray() : [];

	// IsChild is why a junction to Partials or outside Views is never listed or walked.
	// One directory read brings the attributes too, which a listing through IFileSystem plus a stat per entry does not.
	private IEnumerable<FileSystemInfo> Entries(string folder)
	{
		try
		{
			// Opens the folder when called, so only this call needs the catch and the rest stays lazy.
			return new DirectoryInfo(_viewsFileSystem.GetFullPath(folder)).EnumerateFileSystemInfos().Where(e => IsChild(folder, e));
		}
		catch (UnauthorizedAccessException ex)
		{
			_logger.LogError(ex, "Not authorized to list '{Folder}'", folder);
		}
		catch (DirectoryNotFoundException ex)
		{
			_logger.LogError(ex, "Directory not found for '{Folder}'", folder);
		}

		return [];
	}

	private static bool IsChild(string folder, FileSystemInfo entry) =>
		!entry.Attributes.HasFlag(FileAttributes.ReparsePoint) &&
		(entry is DirectoryInfo ? folder.Length > 0 || !ViewPath.IsPartials(entry.Name) : folder.Length > 0 && ViewPath.IsViewFile(entry.Name));

	private IEnumerable<string> Directories(string folder) => Entries(folder).OfType<DirectoryInfo>().Select(e => Path.Combine(folder, e.Name));

	private IEnumerable<string> Files(string folder) => Entries(folder).OfType<FileInfo>().Select(e => Path.Combine(folder, e.Name));

	// The base class's own methods are not virtual and count children without the filters above, so a folder holding only notes.txt would get an arrow.
	// Children and siblings are mapped here too: the base maps each folder with two more file system calls.
	FileSystemTreeItemPresentationModel[] IFileSystemTreeService.GetPathViewModels(string path, int skip, int take, out long totalItems)
	{
		var items = Listing(path);
		totalItems = items.Length;
		return items.Skip(skip).Take(take).Select(i => Map(i.Path, i.IsFolder)).ToArray();
	}

	FileSystemTreeItemPresentationModel[] IFileSystemTreeService.GetAncestorModels(string path, bool includeSelf) =>
		Visible(path) is { } visible ? WithFilteredHasChildren(GetAncestorModels(visible, includeSelf)) : [];

	FileSystemTreeItemPresentationModel[] IFileSystemTreeService.GetSiblingsViewModels(string path, int before, int after, out long totalBefore, out long totalAfter)
	{
		totalBefore = totalAfter = 0;
		if (Visible(path) is not { } visible)
		{
			return [];
		}

		var names = Names(visible);
		var items = Listing(Join(names[..^1]));
		var position = Array.FindIndex(items, i => Path.GetFileName(i.Path) == names[^1]);
		// Unchecked int arithmetic on purpose: the base wraps the same way, so extreme windows must too.
		totalBefore = Math.Max(0, position - before);
		totalAfter = Math.Max(0, items.Length - 1 - (position + after));
		return items.Where((_, i) => i >= position - before && i <= position + after).Select(i => Map(i.Path, i.IsFolder)).ToArray();
	}

	private (string Path, bool IsFolder)[] Listing(string path) =>
		GetDirectories(path).Select(d => (Path: d, IsFolder: true)).Concat(GetFiles(path).Select(f => (Path: f, IsFolder: false))).ToArray();

	// Looks each name up among the real entries of the folder so far, so the file system only ever sees names it listed itself:
	// short names, trailing dots, streams, drives and device paths are not entries. Null when a name isn't one.
	private (string[] Names, bool IsFolder)? Find(string path)
	{
		if (ViewPath.Parse(path) is not { } wanted)
		{
			return null;
		}

		var names = new List<string>();
		var isFolder = true;
		foreach (var name in wanted)
		{
			if (!isFolder)
			{
				return null;
			}

			var folder = Join(names);
			if (Match(Directories(folder), name) is { } directory)
			{
				names.Add(directory);
			}
			else if (Match(Files(folder), name) is { } file)
			{
				names.Add(file);
				isFolder = false;
			}
			else
			{
				return null;
			}
		}

		return (names.ToArray(), isFolder);
	}

	// Prefers the exact name, for a case-sensitive file system holding two that differ in case.
	private static string? Match(IEnumerable<string> entries, string name)
	{
		var real = entries.Select(Path.GetFileName).OfType<string>().ToArray();
		return real.FirstOrDefault(r => r == name) ?? real.FirstOrDefault(r => r.Equals(name, StringComparison.OrdinalIgnoreCase));
	}

	private static string Join(IEnumerable<string> names) => string.Join(Path.DirectorySeparatorChar, names);

	// The real names joined, so what the caller typed is never echoed back. No leading separator: the base would list the root as a nameless ancestor.
	private string? Visible(string path) => Find(path) is { } found && Shown(found) ? Join(found.Names) : null;

	private static bool Shown((string[] Names, bool IsFolder) found) =>
		found.Names.Length > 0 && (found.IsFolder || (found.Names.Length >= 2 && ViewPath.IsViewFile(found.Names[^1])));

	private FileSystemTreeItemPresentationModel Map(string entry, bool isFolder)
	{
		var names = Names(entry);
		return new FileSystemTreeItemPresentationModel
		{
			Path = Virtual(names),
			Name = names[^1],
			HasChildren = isFolder && HasChildren(Join(names)),
			IsFolder = isFolder,
			Parent = names.Length > 1 ? new FileSystemFolderModel { Path = Virtual(names[..^1]) } : null,
		};
	}

	private FileSystemTreeItemPresentationModel[] WithFilteredHasChildren(FileSystemTreeItemPresentationModel[] models)
	{
		foreach (var model in models.Where(m => m.IsFolder))
		{
			// The path is made of listed names, so it needs no walk.
			model.HasChildren = HasChildren(Join(Names(model.Path)));
		}

		return models;
	}

	private bool HasChildren(string folder) => Entries(folder).Any();

	private static string[] Names(string path) => path.Split(['/', '\\'], StringSplitOptions.RemoveEmptyEntries);

	private static string Virtual(IEnumerable<string> names) => "/" + string.Join('/', names);
}
