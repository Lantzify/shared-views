using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
}
