using Microsoft.Extensions.Options;
using Umbraco.Cms.Core.Configuration.Models;

namespace SharedViews.Extensions;

internal static class RuntimeSettingsExtensions
{
	public static bool IsProduction(this IOptions<RuntimeSettings> settings) => settings.Value.Mode == RuntimeMode.Production;
}
