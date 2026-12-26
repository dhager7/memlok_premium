/**
 * Created by delmarhager on 4/17/15.
 */
function renderGames(verse, options) {
	var source = $("#word-blanks-template").html();
	var template = Handlebars.compile(source);
	resetGameMonitor();
	var data = {
			words: []
		},
		verseWords = verse.scripture;
	data.words = _.filter(verseWords.replace(/(\r\n|\n|\r)/gm, " ").replace('  ', ' ').split(' '),
		function (word) {
			return word.length > 0;
		});

	if (options && options.instructions) {
		$('#gameInstructions').html(options.instructions);
	}

	if (options && options.title) {
		$('.HTMLFillInBlanks').html(options.title);
	}

	function prepareBlanks(word) {
		var firstCharacter,
			blanks;

		if (options && options.hard) {
			blanks = " _";
		} else {
			blanks = word.replace(/./gi, "_");
		}

		if (options && options.firstCharacter) {
			firstCharacter = word.charAt(0);
			blanks = firstCharacter + blanks.slice(1);
		}

		return blanks;
	}

	Handlebars.registerHelper('blanks', function () {
		return prepareBlanks(this);

	});

	$('#gameBlanks').empty().html(template(data));

	source = $("#word-buttons-template").html();
	template = Handlebars.compile(source);


	verseWords = data.words.sort(function (x, y) {
		var a = String(x).toUpperCase();
		var b = String(y).toUpperCase();
		if (a > b) {
			return 1;
		}
		if (a < b) {
			return -1;
		}
		return 0;
	});

	resetGameMonitor();
	GGameTracker.words = verseWords.length;
	GGameTracker.verseId = verse.ID || verse.id;
	if (options.gameName) {
		GGameTracker.gameName = options.gameName;
	}
	$('#gameButtons').empty().html(template(data));

	$('.jsGamesReference').html(generateReference(verse));

	updateAppCSS();

	mlShowPage('games');
}
