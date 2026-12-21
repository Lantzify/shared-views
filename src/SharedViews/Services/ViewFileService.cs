using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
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

	private bool IsProductionMode => _runtimeSettings.Value.Mode == RuntimeMode.Production;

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
		if (IsProductionMode)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowedInProductionMode, null);
		}

		if (ViewPath.Parse(path) is null)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowed, null);
		}

		// A well-formed path that names no listed file answers the same whether the file is gone, a link or in Partials, so a write reveals nothing.
		if (_viewTreeService.ResolveFile(path) is not { } real)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotFound, null);
		}

		Attempt<ViewFile?, ViewFileOperationStatus> result = await HandleUpdateAsync(real, content, userKey);
		return await AuditPathAsync(result, AuditType.Save, userKey, Slashes(real));
	}

	public async Task<Attempt<ViewFile?, ViewFileOperationStatus>> CreateFileAsync(string name, string? parentPath, string content, Guid userKey)
	{
		if (IsProductionMode)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowedInProductionMode, null);
		}

		// Files never sit at the Views root (SPEC R8), and a parent the path rule refuses is not allowed either.
		if (ViewPath.Parse(parentPath) is not { Length: > 0 })
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowed, null);
		}

		if (NameStatus(name) is { } nameStatus)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(nameStatus, null);
		}

		if (_viewTreeService.ResolveFolder(parentPath!) is not { } parent)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.ParentNotFound, null);
		}

		// The file system's own check follows the platform's casing, so the walk answers for names that differ only in case (SPEC R4).
		if (_viewTreeService.IsVisible(Path.Join(parent, name)))
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.AlreadyExists, null);
		}

		Attempt<ViewFile?, ViewFileOperationStatus> result = await HandleCreateAsync(name, parent, content, userKey);
		return await AuditPathAsync(result, AuditType.Save, userKey, result.Result is { } created ? Slashes(created.Path) : string.Empty);
	}

	public async Task<Attempt<ViewFile?, ViewFileOperationStatus>> RenameFileAsync(string path, string newName, Guid userKey)
	{
		if (IsProductionMode)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowedInProductionMode, null);
		}

		if (ViewPath.Parse(path) is null)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotAllowed, null);
		}

		if (_viewTreeService.ResolveFile(path) is not { } real)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.NotFound, null);
		}

		if (NameStatus(newName) is { } nameStatus)
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(nameStatus, null);
		}

		if (_viewTreeService.IsVisible(Path.Join(Path.GetDirectoryName(real), newName)))
		{
			return Attempt.FailWithStatus<ViewFile?, ViewFileOperationStatus>(ViewFileOperationStatus.AlreadyExists, null);
		}

		Attempt<ViewFile?, ViewFileOperationStatus> result = await HandleRenameAsync(real, newName, userKey);
		return await AuditPathAsync(result, AuditType.Save, userKey, $"{Slashes(real)} -> {(result.Result is { } renamed ? Slashes(renamed.Path) : string.Empty)}");
	}

	public async Task<ViewFileOperationStatus> DeleteFileAsync(string path, Guid userKey)
	{
		if (IsProductionMode)
		{
			return ViewFileOperationStatus.NotAllowedInProductionMode;
		}

		if (ViewPath.Parse(path) is null)
		{
			return ViewFileOperationStatus.NotAllowed;
		}

		if (_viewTreeService.ResolveFile(path) is not { } real)
		{
			return ViewFileOperationStatus.NotFound;
		}

		ViewFileOperationStatus status = await HandleDeleteAsync(real, userKey);
		if (status == ViewFileOperationStatus.Success)
		{
			await _auditService.AddAsync(AuditType.Delete, userKey, -1, EntityType, comment: Slashes(real));
		}

		return status;
	}

	// Checked before the name is looked up, so a refusal never depends on what is on disk: an existing notes.txt is no reason to say AlreadyExists.
	// A valid name is one that ViewPath.Parse reads as one name and nothing else: no separator, no dot segment, no stream, no drive.
	private static ViewFileOperationStatus? NameStatus(string name) =>
		ViewPath.Parse(name) is not [var single] || single != name ? ViewFileOperationStatus.InvalidName
		: !ViewPath.IsViewFile(name) ? ViewFileOperationStatus.InvalidFileExtension
		: null;

	private static string Slashes(string path) => path.Replace(Path.DirectorySeparatorChar, '/');

	// The base's audit entry names no file, so a second one carries the path (SPEC R7).
	private async Task<Attempt<ViewFile?, ViewFileOperationStatus>> AuditPathAsync(Attempt<ViewFile?, ViewFileOperationStatus> result, AuditType type, Guid userKey, string comment)
	{
		if (result.Success)
		{
			await _auditService.AddAsync(type, userKey, -1, EntityType, comment: comment);
		}

		return result;
	}
}
