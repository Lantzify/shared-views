using Umbraco.Cms.Api.Management.Services.FileSystem;
using Umbraco.Cms.Api.Management.ViewModels.Tree;

namespace SharedViews.Services.Interfaces;

public interface IViewTreeService : IFileSystemTreeService
{
	/// <summary>Whether the tree may show this path: an existing folder under Views other than Partials, or an existing .cshtml file in one. The Views root itself isn't.</summary>
	bool IsVisible(string path);

	/// <summary>The real path (with the file system's separators) of the visible .cshtml file a path names, built from the names the file system lists. Null for anything else.</summary>
	string? ResolveFile(string path);

	/// <summary>The real path of the folder under Views a path names, built from the names the file system lists. Null for the Views root, a Partials path, a file or anything that isn't there.</summary>
	string? ResolveFolder(string path);

	/// <summary>The tree item for a path the tree may show (see <see cref="IsVisible"/>), with its real name and parent, or null.</summary>
	FileSystemTreeItemPresentationModel? GetItem(string path);
}
