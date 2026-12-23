using Asp.Versioning;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Api.Common.Attributes;
using Umbraco.Cms.Api.Common.ViewModels.Pagination;
using Umbraco.Cms.Api.Management.Controllers.Tree;
using Umbraco.Cms.Api.Management.Routing;
using Umbraco.Cms.Api.Management.ViewModels.Tree;
using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Web.Common.Authorization;

namespace SharedViews.Controllers.Tree;

// Not a SharedViewsControllerBase: it has to extend FileSystemTreeControllerBase, so it repeats that base's attributes.
[ApiVersion("1.0")]
[VersionedApiBackOfficeRoute($"{Constants.ApiName}/tree")]
[MapToApi(Constants.ApiName)]
[ApiExplorerSettings(GroupName = "Shared Views")]
[Authorize(Policy = AuthorizationPolicies.TreeAccessPartialViews)]
public class ViewTreeController : FileSystemTreeControllerBase
{
	private readonly IViewTreeService _viewTreeService;

	public ViewTreeController(IViewTreeService viewTreeService)
		: base(viewTreeService) => _viewTreeService = viewTreeService;

	// The base class still requires this until Umbraco 19. The tree service holds the file system, so it stays unused.
	[Obsolete("Included in the service class. Scheduled to be removed in Umbraco 19.")]
	protected override IFileSystem FileSystem { get; } = null!;

	[HttpGet("root")]
	[ProducesResponseType(typeof(PagedViewModel<FileSystemTreeItemPresentationModel>), StatusCodes.Status200OK)]
	[EndpointSummary("Gets the folders at the root of Views.")]
	[EndpointDescription("Gets a paginated collection of the folders directly under Views, without Partials.")]
	public async Task<ActionResult<PagedViewModel<FileSystemTreeItemPresentationModel>>> Root(
		CancellationToken cancellationToken,
		int skip = 0,
		int take = 100)
		=> await GetRoot(skip, take);

	[HttpGet("children")]
	[ProducesResponseType(typeof(PagedViewModel<FileSystemTreeItemPresentationModel>), StatusCodes.Status200OK)]
	[EndpointSummary("Gets the children of a folder in Views.")]
	[EndpointDescription("Gets a paginated collection of the subfolders and .cshtml files of the provided folder.")]
	public async Task<ActionResult<PagedViewModel<FileSystemTreeItemPresentationModel>>> Children(
		CancellationToken cancellationToken,
		string parentPath,
		int skip = 0,
		int take = 100)
		=> await GetChildren(parentPath, skip, take);

	[HttpGet("ancestors")]
	[ProducesResponseType(typeof(IEnumerable<FileSystemTreeItemPresentationModel>), StatusCodes.Status200OK)]
	[ProducesResponseType(StatusCodes.Status404NotFound)]
	[EndpointSummary("Gets the ancestors of an item in Views.")]
	[EndpointDescription("Gets the folders above the provided path, and the item itself.")]
	public async Task<ActionResult<IEnumerable<FileSystemTreeItemPresentationModel>>> Ancestors(
		CancellationToken cancellationToken,
		string descendantPath)
		=> _viewTreeService.IsVisible(descendantPath) ? await GetAncestors(descendantPath) : NotFound();

	[HttpGet("siblings")]
	[ProducesResponseType(typeof(SubsetViewModel<FileSystemTreeItemPresentationModel>), StatusCodes.Status200OK)]
	[ProducesResponseType(StatusCodes.Status404NotFound)]
	[EndpointSummary("Gets the siblings of an item in Views.")]
	[EndpointDescription("Gets the items next to the provided path, in the same folder.")]
	public async Task<ActionResult<SubsetViewModel<FileSystemTreeItemPresentationModel>>> Siblings(
		CancellationToken cancellationToken,
		string path,
		int before,
		int after)
		=> _viewTreeService.IsVisible(path) ? await GetSiblings(path, before, after) : NotFound();
}
