using Umbraco.Cms.Api.Management.Services.FileSystem;

namespace SharedViews.Services.Interfaces;

public interface IViewTreeService : IFileSystemTreeService
{
	/// <summary>Whether the tree may show this path: an existing folder under Views other than Partials, or an existing .cshtml file in one. The Views root itself isn't.</summary>
	bool IsVisible(string path);

	/// <summary>The real path (with the file system's separators) of the visible .cshtml file a path names, built from the names the file system lists. Null for anything else.</summary>
	string? ResolveFile(string path);
}
