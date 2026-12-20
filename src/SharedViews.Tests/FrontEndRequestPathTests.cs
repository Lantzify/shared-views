using System.Reflection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Razor.Hosting;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Moq;
using NUnit.Framework;
using SharedViews.Composers;
using Umbraco.Cms.Api.Management.Routing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.Routing;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace SharedViews.Tests;

public class FrontEndRequestPathTests
{
	private static readonly Type[] RequestPathHooks =
	[
		typeof(IStartupFilter),
		typeof(IMiddleware),
		typeof(IFilterMetadata),
		typeof(IContentFinder),
		typeof(IUrlProvider),
		typeof(IMediaUrlProvider),
		typeof(IPropertyValueConverter),
		typeof(ITagHelper),
		typeof(ViewComponent),
		typeof(INotificationHandler),
	];

	[Test]
	public void S1_AC8_the_composer_registers_nothing_that_runs_on_a_front_end_request()
	{
		var services = new ServiceCollection();
		var builder = new Mock<IUmbracoBuilder>();
		builder.SetupGet(b => b.Services).Returns(services);

		new SharedViewsComposer().Compose(builder.Object);

		var registered = services.Select(d => d.ServiceType).ToList();
		Assert.That(registered.Where(IsOnRequestPath), Is.Empty);
		Assert.That(
			registered.Where(t => t.IsGenericType && t.GetGenericTypeDefinition() == typeof(IConfigureOptions<>)).Select(t => t.GenericTypeArguments[0]),
			Is.EquivalentTo(new[] { typeof(SwaggerGenOptions) }));
	}

	[Test]
	public void S1_AC8_the_package_has_no_middleware_filter_finder_or_notification_handler_and_only_routes_under_the_Management_API()
	{
		var assembly = typeof(SharedViewsComposer).Assembly;
		var types = assembly.GetTypes();

		// A compiled .cshtml in the package would override a site view of the same path.
		Assert.That(assembly.GetCustomAttributes<RazorCompiledItemAttribute>(), Is.Empty);

		// A controller is an action filter by inheritance. What matters is that it is routed under the Management API, below.
		var nonControllers = types.Where(t => !typeof(ControllerBase).IsAssignableFrom(t)).ToList();
		Assert.That(nonControllers.Where(IsOnRequestPath), Is.Empty);

		var controllers = types.Where(t => typeof(ControllerBase).IsAssignableFrom(t) && !t.IsAbstract).ToList();
		Assert.That(controllers, Is.Not.Empty);
		Assert.That(
			controllers.Select(c => c.GetCustomAttributes(typeof(VersionedApiBackOfficeRouteAttribute), inherit: true).Length),
			Has.All.GreaterThan(0));
	}

	private static bool IsOnRequestPath(Type type) => RequestPathHooks.Any(hook => hook.IsAssignableFrom(type));
}
