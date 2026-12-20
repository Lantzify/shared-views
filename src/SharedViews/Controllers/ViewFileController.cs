using Asp.Versioning;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SharedViews.Dtos;
using SharedViews.Models;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Api.Management.ViewModels.FileSystem;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Security;

namespace SharedViews.Controllers;

// No [MapToApiVersion] on the actions: an explicit mapping outranks the tree controller's routes, and `{*path}` would answer them.
[ApiVersion("1.0")]
public class ViewFileController : SharedViewsControllerBase
{
	private readonly IViewFileService _viewFileService;
	private readonly IBackOfficeSecurityAccessor _backOfficeSecurityAccessor;

	public ViewFileController(IViewFileService viewFileService, IBackOfficeSecurityAccessor backOfficeSecurityAccessor)
	{
		_viewFileService = viewFileService;
		_backOfficeSecurityAccessor = backOfficeSecurityAccessor;
	}

	[HttpGet("{*path}")]
	[ProducesResponseType(typeof(ViewFileResponseModel), StatusCodes.Status200OK)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
	[EndpointSummary("Gets a view file by path.")]
	[EndpointDescription("Gets a .cshtml file under Views, other than in Partials, by its path relative to Views.")]
	public async Task<IActionResult> ByPath(CancellationToken cancellationToken, string path)
	{
		ViewFile? file = await _viewFileService.GetFileAsync(DecodePath(path));
		return file is null ? ViewFileOperationStatusResult(ViewFileOperationStatus.NotFound) : Ok(Map(file));
	}

	[HttpPut("{*path}")]
	[ProducesResponseType(StatusCodes.Status200OK)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
	[ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
	[EndpointSummary("Updates a view file.")]
	[EndpointDescription("Saves the content of a .cshtml file under Views, other than in Partials.")]
	public async Task<IActionResult> Update(CancellationToken cancellationToken, string path, UpdateViewFileRequestModel updateViewModel)
	{
		Attempt<ViewFile?, ViewFileOperationStatus> attempt = await _viewFileService.UpdateFileAsync(
			DecodePath(path),
			updateViewModel.Content,
			CurrentUserKey(_backOfficeSecurityAccessor));

		return attempt.Success ? Ok() : ViewFileOperationStatusResult(attempt.Status);
	}

	private static ViewFileResponseModel Map(ViewFile file)
	{
		var names = file.Path.Split(System.IO.Path.DirectorySeparatorChar);
		return new ViewFileResponseModel
		{
			Path = "/" + string.Join('/', names),
			Name = names[^1],
			Parent = new FileSystemFolderModel { Path = "/" + string.Join('/', names[..^1]) },
			Content = file.Content ?? string.Empty,
		};
	}
}
