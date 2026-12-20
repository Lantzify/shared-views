using SharedViews.Models;
using Umbraco.Cms.Core;

namespace SharedViews.Services.Interfaces;

public interface IViewFileService
{
	/// <summary>The file at a path as the caller wrote it, or null when the path is not a visible .cshtml file (SPEC R2).</summary>
	Task<ViewFile?> GetFileAsync(string path);

	/// <summary>Saves a visible file's content. <see cref="ViewFileOperationStatus.NotAllowed"/> when the path is refused, <see cref="ViewFileOperationStatus.NotFound"/> when it names no visible file.</summary>
	Task<Attempt<ViewFile?, ViewFileOperationStatus>> UpdateFileAsync(string path, string content, Guid userKey);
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
}
