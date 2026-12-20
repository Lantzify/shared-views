using SharedViews.Models;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Notifications;

namespace SharedViews.Notifications;

public class ViewFileSavingNotification : SavingNotification<ViewFile>
{
	public ViewFileSavingNotification(ViewFile target, EventMessages messages)
		: base(target, messages)
	{
	}
}
