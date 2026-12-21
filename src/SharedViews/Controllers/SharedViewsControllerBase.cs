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
				ViewFileOperationStatus.AlreadyExists => BadRequest(problemDetailsBuilder
					.WithTitle("View already exists")
					.WithDetail("A view with the same name already exists in this folder.")
					.Build()),
				ViewFileOperationStatus.ParentNotFound => BadRequest(problemDetailsBuilder
					.WithTitle("Parent not found")
					.WithDetail("The parent is not a folder under Views.")
					.Build()),
				ViewFileOperationStatus.InvalidName => BadRequest(problemDetailsBuilder
					.WithTitle("Invalid name")
					.WithDetail("The view name is invalid.")
					.Build()),
				ViewFileOperationStatus.InvalidFileExtension => BadRequest(problemDetailsBuilder
					.WithTitle("Invalid file extension")
					.WithDetail("A view must have the .cshtml extension.")
					.Build()),
				ViewFileOperationStatus.PathTooLong => BadRequest(problemDetailsBuilder
					.WithTitle("Path too long")
					.WithDetail("The file path is too long.")
					.Build()),
				ViewFileOperationStatus.NotAllowed => BadRequest(problemDetailsBuilder
					.WithTitle("Not allowed")
					.WithDetail("The path is not a view file this package may change.")
					.Build()),
				ViewFileOperationStatus.NotEmpty => BadRequest(problemDetailsBuilder
					.WithTitle("Not empty")
					.WithDetail("The folder is not empty and can therefore not be deleted.")
					.Build()),
				ViewFileOperationStatus.NotAllowedInProductionMode => BadRequest(problemDetailsBuilder
					.WithTitle("Not allowed in production mode")
					.WithDetail("View modifications are not allowed when running in production mode.")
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
