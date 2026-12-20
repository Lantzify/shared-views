using Microsoft.Extensions.Logging;
using SharedViews.Helpers;
using SharedViews.Models;
using SharedViews.Notifications;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Core;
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

	public ViewFileService(
		ICoreScopeProvider provider,
		ILoggerFactory loggerFactory,
		IEventMessagesFactory eventMessagesFactory,
		ViewFileRepository repository,
		ILogger<StylesheetService> logger,
		IUserIdKeyResolver userIdKeyResolver,
		IAuditService auditService,
		IViewTreeService viewTreeService)
		: base(provider, loggerFactory, eventMessagesFactory, repository, logger, userIdKeyResolver, auditService)
	{
		_viewTreeService = viewTreeService;
		_auditService = auditService;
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
		if (result.Success)
		{
			// The base's audit entry names no file, so this one carries the path (SPEC R7).
			await _auditService.AddAsync(AuditType.Save, userKey, -1, EntityType, comment: real.Replace(Path.DirectorySeparatorChar, '/'));
		}

		return result;
	}
}
