using SharedViews.Helpers;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Core;

namespace SharedViews.Services;

/// <summary>Turns a path into the real path it names, so the file and folder services answer alike.</summary>
internal static class ViewGuards
{
	/// <summary>
	/// The real path a path names, or <see cref="ViewFileOperationStatus.NotAllowed"/> when the path rule refuses it and <see cref="ViewFileOperationStatus.NotFound"/> when it names nothing the tree lists.
	/// </summary>
	public static Attempt<string?, ViewFileOperationStatus> Resolve(string path, Func<string, string?> resolve)
	{
		if (ViewPath.Parse(path) is null)
		{
			return Attempt.FailWithStatus<string?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowed, null);
		}

		return resolve(path) is { } real
			? Attempt.SucceedWithStatus<string?, ViewFileOperationStatus>(ViewFileOperationStatus.Success, real)
			: Attempt.FailWithStatus<string?, ViewFileOperationStatus>(ViewFileOperationStatus.NotFound, null);
	}
}
