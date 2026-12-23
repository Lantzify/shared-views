using SharedViews.Models;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Notifications;

namespace SharedViews.Notifications;

public class ViewFileDeletingNotification : DeletingNotification<ViewFile>
{
	public ViewFileDeletingNotification(ViewFile target, EventMessages messages)
		: base(target, messages)
	{
	}
}
