using Asp.Versioning;
using Microsoft.AspNetCore.Mvc.ApiExplorer;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.OpenApi;
using SharedViews.Services;
using SharedViews.Services.Interfaces;
using Swashbuckle.AspNetCore.SwaggerGen;
using Umbraco.Cms.Api.Common.OpenApi;
using Umbraco.Cms.Api.Management.OpenApi;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;

namespace SharedViews.Composers;

public sealed class SharedViewsComposer : IComposer
{
	public void Compose(IUmbracoBuilder builder)
	{
		builder.Services.AddSingleton<IViewTreeService, ViewTreeService>();
		builder.Services.AddSingleton<ViewFileRepository>();
		builder.Services.AddSingleton<IViewFileService, ViewFileService>();
		builder.Services.AddSingleton<IViewFolderService, ViewFolderService>();
		builder.Services.AddSingleton<IOperationIdHandler, SharedViewsOperationIdHandler>();
		builder.Services.Configure<SwaggerGenOptions>(options =>
		{
			options.SwaggerDoc(Constants.ApiName, new OpenApiInfo { Title = "Shared Views Backoffice API", Version = "1.0" });
			options.OperationFilter<SharedViewsOperationSecurityFilter>();
		});
	}

	private sealed class SharedViewsOperationSecurityFilter : BackOfficeSecurityRequirementsOperationFilterBase
	{
		protected override string ApiName => Constants.ApiName;
	}

	private sealed class SharedViewsOperationIdHandler : OperationIdHandler
	{
		public SharedViewsOperationIdHandler(IOptions<ApiVersioningOptions> apiVersioningOptions)
			: base(apiVersioningOptions)
		{
		}

		protected override bool CanHandle(ApiDescription apiDescription, ControllerActionDescriptor controllerActionDescriptor) =>
			controllerActionDescriptor.ControllerTypeInfo.Namespace?.StartsWith("SharedViews.Controllers", StringComparison.Ordinal) is true;
	}
}
