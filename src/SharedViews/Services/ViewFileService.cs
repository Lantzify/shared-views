using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SharedViews.Extensions;
using SharedViews.Helpers;
using SharedViews.Models;
using SharedViews.Notifications;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Configuration.Models;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Core.Scoping;
using Umbraco.Cms.Core.Services;

namespace SharedViews.Services;

internal sealed class ViewFileService : FileServiceOperationBase<ViewFileRepository, ViewFile, ViewFileOperationStatus>, IViewFileService
{
	private readonly IViewTreeService _viewTreeService;
	private readonly IAuditService _auditService;
	private readonly IOptions<RuntimeSettings> _runtimeSettings;

	public ViewFileService(
		ICoreScopeProvider provider,
		ILoggerFactory loggerFactory,
		IEventMessagesFactory eventMessagesFactory,
		ViewFileRepository repository,
		// The CMS base requires this logger type (FileServiceOperationBase, 17.3.0), whatever the service.
		ILogger<StylesheetService> logger,
		IUserIdKeyResolver userIdKeyResolver,
		IAuditService auditService,
		IViewTreeService viewTreeService,
		IOptions<RuntimeSettings> runtimeSettings)
		: base(provider, loggerFactory, eventMessagesFactory, repository, logger, userIdKeyResolver, auditService)
	{
		_viewTreeService = viewTreeService;
		_auditService = auditService;
		_runtimeSettings = runtimeSettings;
	}

	protected override string[] AllowedFileExtensions { get; } = [".cshtml"];

	protected override ViewFileOperationStatus Success => ViewFileOperationStatus.Success;

	protected override ViewFileOperationStatus NotFound => ViewFileOperationStatus.NotFound;

	protected override ViewFileOperationStatus CancelledByNotification => ViewFileOperationStatus.CancelledByNotification;

	protected override ViewFileOperationStatus PathTooLong => ViewFileOperationStatus.PathTooLong;

	protected override ViewFileOperationStatus AlreadyExists => ViewFileOperationStatus.AlreadyExists;

	protected override ViewFileOperationStatus ParentNotFound => ViewFileOperationStatus.ParentNotFound;

	protected override ViewFileOperationStatus InvalidName => ViewFileOperationStatus.InvalidName;

	protected override ViewFileOperationStatus InvalidFileExtension => ViewFileOperationStatus.InvalidFileExtension;

	protected override string EntityType => "ViewFile";

	protected override SavingNotification<ViewFile> SavingNotification(ViewFile target, EventMessages messages) => new ViewFileSavingNotification(target, messages);

	protected override SavedNotification<ViewFile> SavedNotification(ViewFile target, EventMessages messages) => new ViewFileSavedNotification(target, messages);

	protected override DeletingNotification<ViewFile> DeletingNotification(ViewFile target, EventMessages messages) => new ViewFileDeletingNotification(target, messages);

	protected override DeletedNotification<ViewFile> DeletedNotification(ViewFile target, EventMessages messages) => new ViewFileDeletedNotification(target, messages);

	protected override ViewFile CreateEntity(string path, string? content) => new(path) { Content = content };

	// Only a path the tree service resolved reaches the repository, so only names it listed are ever opened.
	public async Task<ViewFile?> GetFileAsync(string path) =>
		_viewTreeService.ResolveFile(path) is { } real ? await GetAsync(real) : null;

	public async Task<Attempt<ViewFile?, ViewFileOperationStatus>> UpdateFileAsync(string path, string content, Guid userKey)
	{
		if (_runtimeSettings.IsProduction())
		{
			return Failed(ViewFileOperationStatus.NotAllowedInProductionMode);
		}

		// A well-formed path that names no listed file answers the same whether the file is gone, a link or in Partials, so a write reveals nothing.
		Attempt<string?, ViewFileOperationStatus> resolved = ViewGuards.Resolve(path, _viewTreeService.ResolveFile);
		if (!resolved.Success)
		{
			return Failed(resolved.Status);
		}

		var real = resolved.Result!;

		Attempt<ViewFile?, ViewFileOperationStatus> result = await HandleUpdateAsync(real, content, userKey);
		if (result.Success)
		{
			await AuditPathAsync(AuditType.Save, userKey, ViewPath.Slashes(real));
		}

		return result;
	}

	public async Task<Attempt<ViewFile?, ViewFileOperationStatus>> CreateFileAsync(string name, string? parentPath, string content, Guid userKey)
	{
		if (_runtimeSettings.IsProduction())
		{
			return Failed(ViewFileOperationStatus.NotAllowedInProductionMode);
		}

		// Files never sit at the Views root (SPEC R8), and a parent the path rule refuses is not allowed either.
		if (ViewPath.Parse(parentPath) is not { Length: > 0 })
		{
			return Failed(ViewFileOperationStatus.NotAllowed);
		}

		if (NameStatus(name) is { } nameStatus)
		{
			return Failed(nameStatus);
		}

		if (_viewTreeService.ResolveFolder(parentPath!) is not { } parent)
		{
			return Failed(ViewFileOperationStatus.ParentNotFound);
		}

		// The file system's own check follows the platform's casing, so the walk answers for names that differ only in case (SPEC R4).
		if (_viewTreeService.IsVisible(Path.Join(parent, name)))
		{
			return Failed(ViewFileOperationStatus.AlreadyExists);
		}

		Attempt<ViewFile?, ViewFileOperationStatus> result = await HandleCreateAsync(name, parent, content, userKey);
		if (result.Success)
		{
			await AuditPathAsync(AuditType.Save, userKey, ViewPath.Slashes(result.Result!.Path));
		}

		return result;
	}

	public async Task<Attempt<ViewFile?, ViewFileOperationStatus>> RenameFileAsync(string path, string newName, Guid userKey)
	{
		if (_runtimeSettings.IsProduction())
		{
			return Failed(ViewFileOperationStatus.NotAllowedInProductionMode);
		}

		Attempt<string?, ViewFileOperationStatus> resolved = ViewGuards.Resolve(path, _viewTreeService.ResolveFile);
		if (!resolved.Success)
		{
			return Failed(resolved.Status);
		}

		var real = resolved.Result!;

		if (NameStatus(newName) is { } nameStatus)
		{
			return Failed(nameStatus);
		}

		if (_viewTreeService.IsVisible(Path.Join(Path.GetDirectoryName(real), newName)))
		{
			return Failed(ViewFileOperationStatus.AlreadyExists);
		}

		Attempt<ViewFile?, ViewFileOperationStatus> result = await HandleRenameAsync(real, newName, userKey);
		if (result.Success)
		{
			await AuditPathAsync(AuditType.Save, userKey, $"{ViewPath.Slashes(real)} -> {ViewPath.Slashes(result.Result!.Path)}");
		}

		return result;
	}

	public async Task<ViewFileOperationStatus> DeleteFileAsync(string path, Guid userKey)
	{
		if (_runtimeSettings.IsProduction())
		{
			return ViewFileOperationStatus.NotAllowedInProductionMode;
		}

		Attempt<string?, ViewFileOperationStatus> resolved = ViewGuards.Resolve(path, _viewTreeService.ResolveFile);
		if (!resolved.Success)
		{
			return resolved.Status;
		}

		var real = resolved.Result!;

		ViewFileOperationStatus status = await HandleDeleteAsync(real, userKey);
		if (status == ViewFileOperationStatus.Success)
		{
			await AuditPathAsync(AuditType.Delete, userKey, ViewPath.Slashes(real));
		}

		return status;
	}

	private static Attempt<ViewFile?, ViewFileOperationStatus> Failed(ViewFileOperationStatus status) =>
		Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(status, null);

	// Checked before the name is looked up, so a refusal never depends on what is on disk: an existing notes.txt is no reason to say AlreadyExists.
	private static ViewFileOperationStatus? NameStatus(string name) =>
		!ViewPath.IsName(name) ? ViewFileOperationStatus.InvalidName
		: !ViewPath.IsViewFile(name) ? ViewFileOperationStatus.InvalidFileExtension
		: null;

	// The base's audit entry names no file, so a second one carries the path (SPEC R7).
	private Task AuditPathAsync(AuditType type, Guid userKey, string comment) =>
		_auditService.AddAsync(type, userKey, -1, EntityType, comment: comment);
}
