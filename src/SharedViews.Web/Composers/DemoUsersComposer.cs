using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Extensions;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.Models.Membership;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Core.Security;
using Umbraco.Cms.Core.Services;

namespace SharedViews.Web.Composers;

// Demo-site seed for the E2E tests
public class DemoUsersComposer : IComposer
{
	public void Compose(IUmbracoBuilder builder) =>
		builder.AddNotificationAsyncHandler<UmbracoApplicationStartedNotification, DemoUsersSeeder>();
}

public class DemoUsersSeeder : INotificationAsyncHandler<UmbracoApplicationStartedNotification>
{
	private static readonly (string Email, string Password, string Name, Guid GroupKey)[] Users =
	[
		("editor@example.com", "Editor1234!", "Content Editor", Constants.Security.EditorGroupKey),
		("settings@example.com", "Settings1234!", "Settings User", Constants.Security.AdminGroupKey),
	];

	private readonly IRuntimeState _runtimeState;
	private readonly IUserService _userService;
	private readonly IServiceScopeFactory _scopeFactory;

	public DemoUsersSeeder(IRuntimeState runtimeState, IUserService userService, IServiceScopeFactory scopeFactory)
	{
		_runtimeState = runtimeState;
		_userService = userService;
		_scopeFactory = scopeFactory;
	}

	public async Task HandleAsync(UmbracoApplicationStartedNotification notification, CancellationToken cancellationToken)
	{
		if (_runtimeState.Level != RuntimeLevel.Run)
		{
			return;
		}

		foreach (var (email, password, name, groupKey) in Users)
		{
			if (_userService.GetByEmail(email) is not null)
			{
				continue;
			}

			var created = await _userService.CreateAsync(
				Constants.Security.SuperUserKey,
				new UserCreateModel
				{
					Email = email,
					UserName = email,
					Name = name,
					UserGroupKeys = new HashSet<Guid> { groupKey },
				},
				approveUser: true);

			using IServiceScope scope = _scopeFactory.CreateScope();
			ICoreBackOfficeUserManager userManager = scope.ServiceProvider.GetRequiredService<ICoreBackOfficeUserManager>();
			var user = created.Result.CreatedUser!;
			var token = await userManager.GeneratePasswordResetTokenAsync(user);
			await _userService.ChangePasswordAsync(
				user.Key,
				new ChangeUserPasswordModel { UserKey = user.Key, NewPassword = password, ResetPasswordToken = token.Result.ToUrlBase64() });
		}
	}
}
