using Asp.Versioning;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SharedViews.Dtos;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Api.Management.ViewModels.Tree;

namespace SharedViews.Controllers;

// No [MapToApiVersion] on the action, for the reason given on ViewFileController.
[ApiVersion("1.0")]
public class ViewItemController : SharedViewsControllerBase
{
	private readonly IViewTreeService _viewTreeService;

	public ViewItemController(IViewTreeService viewTreeService) => _viewTreeService = viewTreeService;

	[HttpGet("item")]
	[ProducesResponseType(typeof(IEnumerable<ViewItemResponseModel>), StatusCodes.Status200OK)]
	[EndpointSummary("Gets a collection of view items.")]
	[EndpointDescription("Gets the name and parent of each of the provided paths, leaving out the ones that are not a folder or .cshtml file the tree shows.")]
	public Task<IActionResult> Item(CancellationToken cancellationToken, [FromQuery(Name = "path")] HashSet<string> paths)
	{
		IEnumerable<ViewItemResponseModel> items = paths
			.Select(path => _viewTreeService.GetItem(path))
			.OfType<FileSystemTreeItemPresentationModel>()
			.Select(item => new ViewItemResponseModel { Path = item.Path, Name = item.Name, Parent = item.Parent, IsFolder = item.IsFolder });
		return Task.FromResult<IActionResult>(Ok(items));
	}
}
