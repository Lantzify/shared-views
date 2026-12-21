using Asp.Versioning;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SharedViews.Dtos;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Api.Management.ViewModels.FileSystem;
using Umbraco.Cms.Core;

namespace SharedViews.Controllers;

// No [MapToApiVersion] on the actions, as on ViewFileController: an explicit mapping outranks the tree controller's routes, and `{*path}` would answer them.
[ApiVersion("1.0")]
public class ViewFolderController : SharedViewsControllerBase
{
	private readonly IViewFolderService _viewFolderService;

	public ViewFolderController(IViewFolderService viewFolderService) => _viewFolderService = viewFolderService;

	[HttpGet("folder/{*path}")]
	[ProducesResponseType(typeof(ViewFolderResponseModel), StatusCodes.Status200OK)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
	[EndpointSummary("Gets a view folder by path.")]
	[EndpointDescription("Gets a folder under Views, other than Partials, by its path relative to Views.")]
	public async Task<IActionResult> ByPath(CancellationToken cancellationToken, string path)
	{
		var folder = await _viewFolderService.GetFolderAsync(DecodePath(path));
		return folder is null ? ViewFileOperationStatusResult(ViewFileOperationStatus.NotFound) : Ok(Map(folder));
	}

	[HttpPost("folder")]
	[ProducesResponseType(StatusCodes.Status201Created)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
	[EndpointSummary("Creates a view folder.")]
	[EndpointDescription("Creates a folder in a folder under Views, or at the Views root. Partials can't be created.")]
	public async Task<IActionResult> Create(CancellationToken cancellationToken, CreateViewFolderRequestModel createViewModel)
	{
		Attempt<string?, ViewFileOperationStatus> attempt = await _viewFolderService.CreateFolderAsync(createViewModel.Name, createViewModel.Parent?.Path);
		return attempt.Success
			? CreatedAtPath((ViewFolderController controller) => nameof(ByPath), "/" + attempt.Result!.Replace(System.IO.Path.DirectorySeparatorChar, '/'))
			: ViewFileOperationStatusResult(attempt.Status);
	}

	[HttpDelete("folder/{*path}")]
	[ProducesResponseType(StatusCodes.Status200OK)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
	[EndpointSummary("Deletes a view folder.")]
	[EndpointDescription("Deletes an empty folder under Views, other than Partials.")]
	public async Task<IActionResult> Delete(CancellationToken cancellationToken, string path)
	{
		ViewFileOperationStatus status = await _viewFolderService.DeleteFolderAsync(DecodePath(path));
		return status == ViewFileOperationStatus.Success ? Ok() : ViewFileOperationStatusResult(status);
	}

	private static ViewFolderResponseModel Map(string path)
	{
		var names = path.Split(System.IO.Path.DirectorySeparatorChar);
		return new ViewFolderResponseModel
		{
			Path = "/" + string.Join('/', names),
			Name = names[^1],
			Parent = names.Length > 1 ? new FileSystemFolderModel { Path = "/" + string.Join('/', names[..^1]) } : null,
		};
	}
}
