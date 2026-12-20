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

// Demo-site seed for the E2E tests: an editor whose group has Content and Media but not Settings.
public class ContentOnlyUserComposer : IComposer
{
	public void Compose(IUmbracoBuilder builder) =>
		builder.AddNotificationAsyncHandler<UmbracoApplicationStartedNotification, ContentOnlyUserSeeder>();
}

public class ContentOnlyUserSeeder : INotificationAsyncHandler<UmbracoApplicationStartedNotification>
{
	public const string Email = "editor@example.com";
	public const string Password = "Editor1234!";

	private readonly IRuntimeState _runtimeState;
	private readonly IUserService _userService;
	private readonly IServiceScopeFactory _scopeFactory;

	public ContentOnlyUserSeeder(IRuntimeState runtimeState, IUserService userService, IServiceScopeFactory scopeFactory)
	{
		_runtimeState = runtimeState;
		_userService = userService;
		_scopeFactory = scopeFactory;
	}

	public async Task HandleAsync(UmbracoApplicationStartedNotification notification, CancellationToken cancellationToken)
	{
		if (_runtimeState.Level != RuntimeLevel.Run || _userService.GetByEmail(Email) is not null)
		{
			return;
		}

		var created = await _userService.CreateAsync(
			Constants.Security.SuperUserKey,
			new UserCreateModel
			{
				Email = Email,
				UserName = Email,
				Name = "Content Editor",
				UserGroupKeys = new HashSet<Guid> { Constants.Security.EditorGroupKey },
			},
			approveUser: true);

		using IServiceScope scope = _scopeFactory.CreateScope();
		ICoreBackOfficeUserManager userManager = scope.ServiceProvider.GetRequiredService<ICoreBackOfficeUserManager>();
		var user = created.Result.CreatedUser!;
		var token = await userManager.GeneratePasswordResetTokenAsync(user);
		await _userService.ChangePasswordAsync(
			user.Key,
			new ChangeUserPasswordModel { UserKey = user.Key, NewPassword = Password, ResetPasswordToken = token.Result.ToUrlBase64() });
	}
}
