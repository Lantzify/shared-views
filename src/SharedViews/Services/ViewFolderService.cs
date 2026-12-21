using Microsoft.Extensions.Options;
using SharedViews.Helpers;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Configuration.Models;

namespace SharedViews.Services;

internal sealed class ViewFolderService : IViewFolderService
{
	private readonly ViewFileRepository _repository;
	private readonly IViewTreeService _viewTreeService;
	private readonly IOptions<RuntimeSettings> _runtimeSettings;

	public ViewFolderService(ViewFileRepository repository, IViewTreeService viewTreeService, IOptions<RuntimeSettings> runtimeSettings)
	{
		_repository = repository;
		_viewTreeService = viewTreeService;
		_runtimeSettings = runtimeSettings;
	}

	private bool IsProductionMode => _runtimeSettings.Value.Mode == RuntimeMode.Production;

	// Only a path the tree service resolved reaches the repository, so only names it listed are ever opened.
	public Task<string?> GetFolderAsync(string path) => Task.FromResult(_viewTreeService.ResolveFolder(path));

	public Task<Attempt<string?, ViewFileOperationStatus>> CreateFolderAsync(string name, string? parentPath)
	{
		if (IsProductionMode)
		{
			return Task.FromResult(Failed(ViewFileOperationStatus.NotAllowedInProductionMode));
		}

		// No parent is the Views root, which Parse reads as no names.
		if (ViewPath.Parse(parentPath ?? string.Empty) is not { } parentNames)
		{
			return Task.FromResult(Failed(ViewFileOperationStatus.NotAllowed));
		}

		if (parentNames.Length == 0 && ViewPath.IsPartials(name))
		{
			return Task.FromResult(Failed(ViewFileOperationStatus.NotAllowed));
		}

		if (!IsFolderName(name))
		{
			return Task.FromResult(Failed(ViewFileOperationStatus.InvalidName));
		}

		var parent = parentNames.Length == 0 ? string.Empty : _viewTreeService.ResolveFolder(parentPath!);
		if (parent is null)
		{
			return Task.FromResult(Failed(ViewFileOperationStatus.ParentNotFound));
		}

		// The walk answers for names that differ only in case, and the file system for entries the tree hides (notes.txt, a link).
		var path = Path.Join(parent, name);
		if (_viewTreeService.IsVisible(path) || _repository.FolderExists(path) || _repository.Exists(path))
		{
			return Task.FromResult(Failed(ViewFileOperationStatus.AlreadyExists));
		}

		_repository.AddFolder(path);
		return Task.FromResult(Attempt.SucceedWithStatus<string?, ViewFileOperationStatus>(ViewFileOperationStatus.Success, path));
	}

	public Task<ViewFileOperationStatus> DeleteFolderAsync(string path)
	{
		if (IsProductionMode)
		{
			return Task.FromResult(ViewFileOperationStatus.NotAllowedInProductionMode);
		}

		if (ViewPath.Parse(path) is null)
		{
			return Task.FromResult(ViewFileOperationStatus.NotAllowed);
		}

		if (_viewTreeService.ResolveFolder(path) is not { } real)
		{
			return Task.FromResult(ViewFileOperationStatus.NotFound);
		}

		// Anything on disk counts, as in the CMS, so a folder holding only a file the tree hides is not deleted from under it.
		if (_repository.FolderHasContent(real))
		{
			return Task.FromResult(ViewFileOperationStatus.NotEmpty);
		}

		_repository.DeleteFolder(real);
		return Task.FromResult(ViewFileOperationStatus.Success);
	}

	private static Attempt<string?, ViewFileOperationStatus> Failed(ViewFileOperationStatus status) =>
		Attempt.FailWithStatus<string?, ViewFileOperationStatus>(status, null);

	// One name and nothing else, as ViewPath.Parse reads it under a folder that isn't Partials. Windows drops a trailing dot or space, so such a folder would not have the name asked for.
	private static bool IsFolderName(string name) =>
		ViewPath.Parse($"_/{name}") is ["_", var single] && single == name && !name.EndsWith('.') && !name.EndsWith(' ');
}
