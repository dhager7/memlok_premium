/**
 * Created by delmarhager on 4/21/15.
 */

function renderReviewMsg() {
	var source = $("#continue-review-template").html(),
		template = Handlebars.compile(source);
	var days, day;

	days = parseInt(app.userPreferences.numberOfReviewDays);
	app.userPreferences.verseReviewDays = app.userPreferences.verseReviewDays || [];
	day = app.userPreferences.verseReviewDays.length;
//todo remove
//	day = 20;
	var displayString = 'It is time to add a card';
//	if (day  > parseInt (app.userPreferences.numberOfReviewDays) && app.online === true) {
{
		BootstrapDialog.show({
			type: BootstrapDialog.TYPE_INFO,
			title: 'ADD A CARD',
			message: displayString,
			closable: false,
			buttons: [
				{
					cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
					label: 'OK',
					action: function (dialogRef) {
						dialogRef.close();
						mlShowPage('choose-verse');
					}
				},
				{
					cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft',
					label: 'NOT NOW',
					action: function (dialogRef) {
						dialogRef.close();
					}
				}
			]
		});
	}
}

function removeReviewMsg() {
	$('.template-review-continue').empty();
}

function renderAddVerseMsg() {
	var source = $("#add-verse-template").html(),
		template = Handlebars.compile(source);


	$('.template-add-verse-msg').empty().html(template());

	localizeHTML(HTMLAddVerse);
}

function removeAddVerseMsg() {
	$('.template-add-verse-msg').empty();
}


function renderMessageArea(messages) {
	var source = $("#message-area-template").html(),
		template = Handlebars.compile(source);

	if (messages && messages.length > 0) {
		var data = {};
		data.messages = [];
		messages.forEach ( function (message) {
			if (message.type === 'general') {
				data.messages.push(message.text);
			} else if (message.type === 'upgrade') {
				if (message.version !== buildConfig.version) {
					data.messages.push(message.text);

				}
			}
		});
		$('.template-message-area').empty().html(template(data));
	} else {
		removeMessageArea();
	}

}

function removeMessageArea() {
	$('.template-message-area').empty();
}

