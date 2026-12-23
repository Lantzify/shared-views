using Umbraco.Cms.Core;

namespace SharedViews.Services.Interfaces;

/// <summary>Creating and deleting a folder answer <see cref="ViewFileOperationStatus.NotAllowedInProductionMode"/> in Production mode, before any other check. Reading stays open.</summary>
public interface IViewFolderService
{
	/// <summary>The real path of a visible folder under Views, or null when the path is not one (SPEC R2).</summary>
	Task<string?> GetFolderAsync(string path);

	/// <summary>
	/// Creates a folder in a folder under Views, or at the Views root when there is no parent. <see cref="ViewFileOperationStatus.NotAllowed"/> when the parent is refused or the name is Partials at the root,
	/// <see cref="ViewFileOperationStatus.ParentNotFound"/> when the parent is no visible folder, <see cref="ViewFileOperationStatus.InvalidName"/> and <see cref="ViewFileOperationStatus.AlreadyExists"/> as for files.
	/// The result holds the real path of the new folder.
	/// </summary>
	Task<Attempt<string?, ViewFileOperationStatus>> CreateFolderAsync(string name, string? parentPath);

	/// <summary>Deletes an empty visible folder. <see cref="ViewFileOperationStatus.NotAllowed"/> when the path is refused, <see cref="ViewFileOperationStatus.NotFound"/> when it is no visible folder, <see cref="ViewFileOperationStatus.NotEmpty"/> when anything is in it.</summary>
	Task<ViewFileOperationStatus> DeleteFolderAsync(string path);
}
