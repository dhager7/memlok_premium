function makeTopicList(topics) {
	var allTopics = [];
	var newTopicList = [];
	_.forEach(topics, function (topic) {

		allTopics.push(topic.topic);
	});
	allTopics = _.sortBy(allTopics, function (topic) {
		topic.toLowerCase();
		return topic;
	});

	_.forEach(allTopics, function (topic) {

		newTopicList.push({topic: topic, size: app.btnTopicSize * app.iPadScale});
	});
	return mlUniqBy(newTopicList, 'topic');
}

function createTopicList (topics) {
	var source = $("#topic-buttons-template").html();
	var template = Handlebars.compile(source);

	var newTopicList = makeTopicList(topics);

	var data = {
		topics: newTopicList
	};

	$('#myTopics').empty().html(template(data));
	updateAppCSS();
}
function createTopicListIntro (topics) {
	var source = $("#topic-buttons-intro-template").html();
	var template = Handlebars.compile(source);

	var topicList = [];

	_.forEach (topics, function (topic) {
		topicList.push({topic: topic, size: app.btnTopicSize * app.iPadScale});
	});
	var data = {
		topics: topicList
	};

	$('#introTopics').empty().html(template(data));
	updateAppCSS();

}


// books is in Bible order, so the New Testament starts at Matthew.
function createBookList (books) {
	var source = $("#book-list-template").html();
	var template = Handlebars.compile(source);
	var newTestament = books.indexOf('Matthew');

	var data = {
		testaments: [
			{name: property.oldTestament, books: books.slice(0, newTestament)},
			{name: property.newTestament, books: books.slice(newTestament)}
		]
	};

	$('#myBooks').empty().html(template(data));
	updateAppCSS();

}

function createBookListIntro (books) {
	var source = $("#book-buttons-template").html();
	var template = Handlebars.compile(source);

	var booksList = [];
	_.forEach(books, function(book){
		booksList.push({book: book, size: app.btnTopicSize * app.iPadScale} );
	});
	var data = {
		books: booksList
	};

	$('#myBooksIntro').empty().html(template(data));
	updateAppCSS();

}


