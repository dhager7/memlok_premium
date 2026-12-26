function sortAndDisplayGameResults(gameResults) {
    if (gameResults.length > 0) {
        var source = $("#show-game-results-template").html();
        var template = Handlebars.compile(source);

        _.forEach(gameResults, function (gameResult) {
            gameResult.duration = parseFloat(gameResult.duration);
        })

        var data = {
            gameResults: _.sortBy(gameResults, 'duration')
        };

        $('#show-game-results').empty().html(template(data));
//	$('#show-game-results').innerHeight();
        localizeHTMLReplace(HTMLGameResults);
        setFontSizeInHTML();
    }
}

/**
 * Created by delmarhager on 6/9/16.
 */

function renderGameResults(verse, userPreferences) {
	var source = $("#show-game-results-template").html();

	if (!userPreferences) {
		userPreferences = app.userPreferences;
	}

	if (!userPreferences.games) {
		app.userPreferences.games = [];
	}
    $('#show-game-results').empty();
	//var gameResults = _.find(userPreferences.games, {'verseId': verse.ID});
    memlokServer.getGameInfo({verseId: verse.ID, userId: userPreferences.userId}, function (gameResults) {
        sortAndDisplayGameResults(gameResults);
    })

}

function clearGameResults() {
	$('#show-game-results').empty();
}