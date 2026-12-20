using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SharedViews.Services.Interfaces;
using Umbraco.Cms.Api.Common.Attributes;
using Umbraco.Cms.Api.Management.Controllers;
using Umbraco.Cms.Api.Management.Routing;
using Umbraco.Cms.Web.Common.Authorization;

namespace SharedViews.Controllers;

[VersionedApiBackOfficeRoute(Constants.ApiName)]
[MapToApi(Constants.ApiName)]
[ApiExplorerSettings(GroupName = "Shared Views")]
[Authorize(Policy = AuthorizationPolicies.TreeAccessPartialViews)]
public abstract class SharedViewsControllerBase : FileSystemManagementControllerBase
{
	protected IActionResult ViewFileOperationStatusResult(ViewFileOperationStatus status) =>
		OperationStatusResult(status, problemDetailsBuilder =>
			status switch
			{
				ViewFileOperationStatus.NotFound => NotFound(problemDetailsBuilder
					.WithTitle("View not found")
					.WithDetail("The view was not found.")
					.Build()),
				ViewFileOperationStatus.NotAllowed => BadRequest(problemDetailsBuilder
					.WithTitle("Not allowed")
					.WithDetail("The path is not a view file this package may change.")
					.Build()),
				ViewFileOperationStatus.CancelledByNotification => BadRequest(problemDetailsBuilder
					.WithTitle("Cancelled by notification")
					.WithDetail("A notification handler cancelled the operation.")
					.Build()),
				_ => StatusCode(StatusCodes.Status500InternalServerError, problemDetailsBuilder
					.WithTitle("Unknown view operation status.")
					.Build()),
			});
}
