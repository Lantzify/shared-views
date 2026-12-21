using System.Text;
using SharedViews.Models;
using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Persistence;
using Umbraco.Cms.Core.Persistence.Repositories;

namespace SharedViews.Services;

/// <summary>
/// Reads and writes the paths it is given as they are. They must be names the tree service listed itself,
/// so unlike the CMS's repositories it never calls GetRelativePath, which strips a leading Views folder.
/// </summary>
internal sealed class ViewFileRepository : IFileRepository, IReadRepository<string, ViewFile>, IWriteRepository<ViewFile>, IFileWithFoldersRepository
{
	private readonly IFileSystem _fileSystem;

	public ViewFileRepository(FileSystems fileSystems) =>
		_fileSystem = fileSystems.MvcViewsFileSystem ?? throw new ArgumentException("Missing MVC views file system", nameof(fileSystems));

	public ViewFile? Get(string? id)
	{
		if (id is null || !_fileSystem.FileExists(id))
		{
			return null;
		}

		var file = new ViewFile(id, f => GetFileContent(f.OriginalPath))
		{
			CreateDate = _fileSystem.GetCreated(id).UtcDateTime,
			UpdateDate = _fileSystem.GetLastModified(id).UtcDateTime,
		};
		file.ResetDirtyProperties(false);
		return file;
	}

	public IEnumerable<ViewFile> GetMany(params string[]? ids) => (ids ?? []).Distinct().Select(Get).OfType<ViewFile>();

	public bool Exists(string id) => _fileSystem.FileExists(id);

	public void Save(ViewFile entity)
	{
		// A UTF-8 byte order mark, as the CMS writes its views
		var bytes = Encoding.UTF8.GetPreamble().Concat(Encoding.UTF8.GetBytes(entity.Content ?? string.Empty)).ToArray();
		using var stream = new MemoryStream(bytes);
		_fileSystem.AddFile(entity.Path, stream, true);

		// A rename changes the path, so the file under the old one goes.
		if (entity.OriginalPath is { Length: > 0 } original && original != entity.Path)
		{
			_fileSystem.DeleteFile(original);
		}
	}

	public void Delete(ViewFile entity) => _fileSystem.DeleteFile(entity.Path);

	public Stream GetFileContentStream(string filepath) => _fileSystem.FileExists(filepath) ? _fileSystem.OpenFile(filepath) : Stream.Null;

	public void SetFileContent(string filepath, Stream content) => _fileSystem.AddFile(filepath, content, true);

	public long GetFileSize(string filepath) => _fileSystem.FileExists(filepath) ? _fileSystem.GetSize(filepath) : -1;

	public void AddFolder(string folderPath) => Directory.CreateDirectory(_fileSystem.GetFullPath(folderPath));

	public void DeleteFolder(string folderPath) => _fileSystem.DeleteDirectory(folderPath);

	public bool FolderExists(string folderPath) => _fileSystem.DirectoryExists(folderPath);

	public bool FolderHasContent(string folderPath) => _fileSystem.GetFiles(folderPath).Any() || _fileSystem.GetDirectories(folderPath).Any();

	private string? GetFileContent(string path)
	{
		try
		{
			using var reader = new StreamReader(_fileSystem.OpenFile(path), Encoding.UTF8, true);
			return reader.ReadToEnd();
		}
		catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
		{
			// Deleted or locked meanwhile: the content reads as empty, as the CMS's repositories do.
			return null;
		}
	}
}
