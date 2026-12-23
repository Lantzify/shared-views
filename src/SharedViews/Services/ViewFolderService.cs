using Microsoft.Extensions.Options;
using SharedViews.Extensions;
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

	// Built by the tree service from the names it listed, so the caller's spelling is never echoed back.
	public Task<string?> GetFolderAsync(string path) => Task.FromResult(_viewTreeService.ResolveFolder(path));

	public Task<Attempt<string?, ViewFileOperationStatus>> CreateFolderAsync(string name, string? parentPath)
	{
		if (_runtimeSettings.IsProduction())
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

		if (!ViewPath.IsName(name))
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
		if (_runtimeSettings.IsProduction())
		{
			return Task.FromResult(ViewFileOperationStatus.NotAllowedInProductionMode);
		}

		Attempt<string?, ViewFileOperationStatus> resolved = ViewGuards.Resolve(path, _viewTreeService.ResolveFolder);
		if (!resolved.Success)
		{
			return Task.FromResult(resolved.Status);
		}

		var real = resolved.Result!;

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
}
