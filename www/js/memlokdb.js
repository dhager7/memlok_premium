/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 11/28/13
 * Time: 5:48 PM
 * To change this template use File | Settings | File Templates.
 */


function setUpVerseReference(verse) {
    verse.reference = generateReference(verse);
}

function getBooksOfBibles() {
    mlConstants.booksOfBible = _.uniq(_.map(_.sortBy(allVerses, 'bible_ref_id_start'), 'book'));
}

function setUpVerseVersion(verse) {
    verse.bibleVersion = mlConstants.versions[verse.bible_id];
}

var memlokDB = {

    verses: null,
    verse: null,
    bibleVersion: 1,

    getStockTopics: function () {
        var topics;
        topics = _.uniq(_.map(allVersesOrig, "topic"));
        topics.sort();
        return topics;
    },

    getTopics: function (topics) {
        var topicList = [];
        topics = topics || app.userSession.allTopics || [];

        memlokServer.getTopics(function (topics) {
                app.userSession.allTopics = _.cloneDeep(topics);
                createTopicList(topics);
                app.userSession.topics = app.userSession.topics || [];
                if (topics && topics.length > 0) {
                    _.forEach(topics, function (topic) {
                        topicList.push(topic.topic);
                    })
                    _.forEach(userVerses, function (userVerse) {
                        topicList.push(userVerse.topic);
                    })
                    app.userSession.topics = _.uniq(topicList);
                }
                app.userSession.topics.sort();
                return _.cloneDeep(app.userSession.topics);
                if (topics && topics.length > 0) {
                    _.forEach(topics, function (topic) {
                        topicList.push(topic.topic);
                    })
                    _.forEach(userVerses, function (userVerse) {
                        topicList.push(userVerse.topic);
                    })
                    app.userSession.topics = _.uniq(topicList);
                }
                app.userSession.topics.sort();
            }
        )
        //      } else {
        //          $('#no-topics-off-line').html('');
        //      }

    },
    getVerse: function (verseInfo) {
        var verse;
        if (!verseInfo) {
            return null;
        }
        setupUpSearchArray();
        verse = allVerses [sortedVerses[parseInt(verseInfo.id)]];
        if (verse) {
            memlokDB.setVerseInfo(verse);
///			app.verse = verse;
        } else {
            skipMissingReviewCard(parseInt(verseInfo.id));
            mlConsoleLog('verse not available' + JSON.stringify(verseInfo));
            verse = null;
        }
        return verse;
    },
    getVerseById: function (id) {
        var verse;
        setupUpSearchArray();
        verse = allVerses [sortedVerses[parseInt(id)]];
        if (verse) {
            verse.ID = verse.ID || verse.id;
            memlokDB.setVerseInfo(verse);
            return verse;
        } else {
            return {};
        }
    },
    setVerseInfo: function (verse) {
        memlokDB.verse = _.clone(verse);
        setUpVerseReference(memlokDB.verse);
        setUpVerseVersion(memlokDB.verse);
    }
};