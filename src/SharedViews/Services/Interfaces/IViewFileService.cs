using SharedViews.Models;
using Umbraco.Cms.Core;

namespace SharedViews.Services.Interfaces;

/// <summary>Every write answers <see cref="ViewFileOperationStatus.NotAllowedInProductionMode"/> in Production mode, before any other check. Reads stay open.</summary>
public interface IViewFileService
{
	/// <summary>The file at a path as the caller wrote it, or null when the path is not a visible .cshtml file (SPEC R2).</summary>
	Task<ViewFile?> GetFileAsync(string path);

	/// <summary>Saves a visible file's content. <see cref="ViewFileOperationStatus.NotAllowed"/> when the path is refused, <see cref="ViewFileOperationStatus.NotFound"/> when it names no visible file.</summary>
	Task<Attempt<ViewFile?, ViewFileOperationStatus>> UpdateFileAsync(string path, string content, Guid userKey);

	/// <summary>Creates a file in a folder under Views. <see cref="ViewFileOperationStatus.NotAllowed"/> when there is no parent or it is refused (the Views root, Partials), <see cref="ViewFileOperationStatus.ParentNotFound"/> when it is no visible folder.</summary>
	Task<Attempt<ViewFile?, ViewFileOperationStatus>> CreateFileAsync(string name, string? parentPath, string content, Guid userKey);

	/// <summary>Renames a visible file within its folder. <see cref="ViewFileOperationStatus.NotAllowed"/> when the path is refused, <see cref="ViewFileOperationStatus.NotFound"/> when it names no visible file.</summary>
	Task<Attempt<ViewFile?, ViewFileOperationStatus>> RenameFileAsync(string path, string newName, Guid userKey);

	/// <summary>Deletes a visible file. <see cref="ViewFileOperationStatus.NotAllowed"/> when the path is refused, <see cref="ViewFileOperationStatus.NotFound"/> when it names no visible file.</summary>
	Task<ViewFileOperationStatus> DeleteFileAsync(string path, Guid userKey);
}

public enum ViewFileOperationStatus
{
	Success,
	AlreadyExists,
	ParentNotFound,
	InvalidName,
	InvalidFileExtension,
	PathTooLong,
	CancelledByNotification,
	NotFound,
	NotAllowed,
	NotEmpty,
	NotAllowedInProductionMode,
}
