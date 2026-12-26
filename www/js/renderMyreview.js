function updateCardDeckBack() {
    mlShowPage(browserHistoryBack());
}

function sortBibleVerse() {
    sortCardDeck(true);
}

function sortReview() {
    sortCardDeck(false);
}

function sortCardDeck(byReference) {
    app.sortBibleVerse = byReference;
    renderCardDeck();
    updateAppCSS();
    $('#myReveiwVerses').scrollTop(0);
}

function setReviewFrequency(verse) {
    fillOutVerseBucket(app.userPreferences);
    var cardId = verse.id;
    var bucket = app.userPreferences.verseBucket;
    var card = parseInt(cardId);
    verse.frequencyImage = '';
    if (bucket.daily.indexOf(card) >= 0) {
        verse.frequencyImage = 'dmove.png';
    } else if (bucket.frequent.indexOf(card) >= 0) {
        verse.frequencyImage = 'fmove.png';
    } else if (bucket.occasional.indexOf(card) >= 0) {
        verse.frequencyImage = 'omove.png';
    } else if (bucket.seldom.indexOf(card) >= 0) {
        verse.frequencyImage = 'smove.png';
    } else {
        verse.frequencyImage = 'nblank.png';
    }

    if (verse.frequencyImage === 'nblank.png') {
        card = card.toString();
        if (bucket.daily.indexOf(card) >= 0) {
            verse.frequencyImage = 'dmove.png';
        } else if (bucket.frequent.indexOf(card) >= 0) {
            verse.frequencyImage = 'fmove.png';
        } else if (bucket.occasional.indexOf(card) >= 0) {
            verse.frequencyImage = 'omove.png';
        } else if (bucket.seldom.indexOf(card) >= 0) {
            verse.frequencyImage = 'smove.png';
        } else {
            verse.frequencyImage = 'nblank.png';
        }
    }
}

function changeBucket(id, bucketName) {
    //   fillOutVerseBucket(app.userPreferences)
    if (bucketName === 'seldom') {
        BootstrapDialog.show({
            title: "MOVE TO SELDOM",
            message: "Seldom cards will only be reviewed when you select 'REVIEW SELDOM VERSES' on the Welcome screen or from the Menu.",
            draggable: true,
            closable: false,
            buttons: [{
                label: 'OK',
                cssClass: 'ui-btn-dialog-small btn-outline-memlok',
                action: function (dialogItself) {
                    dialogItself.close();
                }
            }]
        });

    }
    removeFromBucket(id, app.userPreferences.verseBucket);
    addCardToBucket(id, bucketName, app.userPreferences.verseBucket);
    showCardFrequencies();
    app.userPreferences.syncToken = moment().format();
    memlokServer.syncToServer(app.userPreferences, function (rObj) {
        syncFromServerBucketChangeCB(rObj);
        showCardFrequencies();
    });

}
function replaceVerseInBucket(oldIdIn, newIdIn) {
    var bucket = app.userPreferences.verseBucket;
    var oldId = oldIdIn.toString();
    var newId = newIdIn.toString();
    if (bucket.daily && bucket.daily.indexOf(oldId) >= 0 ) {
        let index = bucket.daily.indexOf(oldId);
        bucket.daily[index] = newId;
    } else if (bucket.frequent && bucket.frequent && bucket.frequent.indexOf(oldId) >= 0) {
        let index = bucket.frequent.indexOf(oldId);
        bucket.frequent[index] = newId;
        if (bucket.frequentRandom && bucket.frequentRandom.indexOf(oldId) >= 0) {
            let index = bucket.frequentRandom.indexOf(oldId);
            bucket.frequentRandom[index] = newId;
        }
    } else if (bucket.occasional && bucket.occasional.indexOf(oldId) >= 0) {
        let index = bucket.occasional.indexOf(oldId);
        bucket.occasional[index] = newId;
        if (bucket.occasionalRandom && bucket.occasionalRandom.indexOf(oldId) >= 0) {
            let index = bucket.occasionalRandom.indexOf(newId);
            bucket.occasionalRandom[index] = newId;
        }
    }else if (bucket.seldom && bucket.seldom.indexOf(oldId) >= 0) {
        let index = bucket.seldom.indexOf(oldId);
        bucket.seldom[index] = newId;
        if (bucket.seldomRandom && bucket.seldomRandom.indexOf(oldId) >= 0) {
            let index = bucket.occasionalRandom.indexOf(newId);
            bucket.seldomRandom[index] = newId;
        }
    }
}
function chooseVersion (verse, version) {
    let newId = null;
    let versionId = _.findIndex(mlConstants.verseVersions, function(v) { return v == version; });
    let matches = allVerses.filter(newVerse =>
        newVerse.bible_ref_id_start === verse.bible_ref_id_start && newVerse.bible_id === versionId
    );
    if (matches.length > 0) {
        let matchVerse = matches[0];
        replaceVerseInBucket(verse.id, matchVerse.id);
        writeUserProfile();
        app.userPreferences.syncToken = moment().format();
        memlokServer.syncToServer(app.userPreferences, syncFromServerCardsCB);
    }

    //   alert ( verse.id+ ' : ' + version + 'new verse id: ' + matches[0].id);
}

function chooseNewVersion(verse) {
    var reference = generateReference(verse);
    var version = bibleVersionParen(verse.bible_id);

    BootstrapDialog.show({

            title: function () {
                var title = $('<div class="container"><div class="row"><div class="col-10">' + "CHANGE VERSION" + '</div>' +
                    '<div class="aright moonfont userFontSize icon-cross ui-btn-dialog-medium-size-btn-message" onclick="BootstrapDialog.closeAll();" style=""></div></div></div>');
                return title;
            },
            closable: false,
            message: '<p style="color: var(--ml-error);font-weight: bold;">A change in the version will not show up in review until tomorrow.</p>' + reference + version + '\n' + verse.scripture + '\n ',
            buttons: [
                {
                    label: 'KJ',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        chooseVersion (verse, 'KJ')
                    }
                },
             {
                    label: 'NASB',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        chooseVersion (verse, 'NASB')
                    }
                },
             {
                    label: 'NIV',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        chooseVersion (verse, 'NIV')
                    }
                },
             {
                    label: 'NKJ',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        chooseVersion (verse, 'NKJ')
                    }
                },
             {
                    label: 'ESV',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        chooseVersion (verse, 'ESV')
                    }
                },
             {
                    label: 'NLT',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
                        dialogItself.close();
                        chooseVersion (verse, 'NLT')
                    }
                },
                 {
                    label: 'CANCEL',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
//                    app.verse.id = id;

                        dialogItself.close();
                    }
                }
            ],


            draggable: true
        }
    )
}
function showReviewVerse(id) {
    var verse = getVerseById(id);
    var reference = generateReference(verse);
    var version = bibleVersionParen(verse.bible_id);

    if (parseInt(id) < mlConstants.userVersesStartingIndex && !(app.license === null) && app.online === true) {
        BootstrapDialog.show({

                title: function () {
                    var title = $('<div class="container"><div class="row"><div class="col-10">' + "VERSE" + '</div>' +
                        '<div class="aright moonfont userFontSize icon-cross ui-btn-dialog-medium-size-btn-message" onclick="BootstrapDialog.closeAll();" style=""></div></div></div>');
                    return title;
                },
                closable: false,
                message: reference + version + '\n' + verse.scripture + '\n ', // + id,
                buttons: [
                    {
                        label: 'REMOVE',
                        cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
//                    app.verse.id = id;
                            deleteCurrentCard(id);

                            dialogItself.close();
                        }
                    },
                    {
                        label: 'CHANGE VERSION',
                        cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
//                    app.verse.id = id;

                            chooseNewVersion(verse);
                            dialogItself.close();
                        }
                    },
                    {
                        label: 'CANCEL',
                        cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
//                    app.verse.id = id;

                            dialogItself.close();
                        }
                    }
                ],


                draggable: true
            }
        )
    } else if (app.online === true) {
        BootstrapDialog.show({

                title: function () {
                    var title = $('<div class="container"><div class="row"><div class="col-10">' + "VERSE" + '</div>' +
                        '<div class="aright moonfont userFontSize icon-cross ui-btn-dialog-medium-size-btn-message" onclick="BootstrapDialog.closeAll();" style=""></div></div></div>');
                    return title;
                },
                closable: false,
                message: reference + version + '\n' + verse.scripture + '\n ', // + id,
                buttons: [
                    {
                        label: 'REMOVE',
                        cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
//                    app.verse.id = id;
                            deleteCurrentCard(id);

                            dialogItself.close();
                        }
                    },
                    {
                        label: 'CANCEL',
                        cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                        action: function (dialogItself) {
//                    app.verse.id = id;

                            dialogItself.close();
                        }
                    }
                ],


                draggable: true
            }
        )
    }
else {
    BootstrapDialog.show({

            title: function () {
                var title = $('<div class="container"><div class="row"><div class="col-10">' + "VERSE" + '</div>' +
                    '<div class="aright moonfont userFontSize icon-cross ui-btn-dialog-medium-size-btn-message" onclick="BootstrapDialog.closeAll();" style=""></div></div></div>');
                return title;
            },
            closable: false,
            message: reference + version + '\n' + verse.scripture + '\n ', // + id,
            buttons: [

                {
                    label: 'CLOSE',
                    cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogItself) {
//                    app.verse.id = id;

                        dialogItself.close();
                    }
                }
            ],


            draggable: true
        }
    )
}

}

function displayReviewProgress() {
    var dataNav = {};
    dataNav.title = "CARD DECK";
    dataNav.template = '#nav-header-card-deck-template';
    dataNav.location = '#my-review-header';
    dataNav.backFunc = 'updateCardDeckBack();';
    renderNavHeader(dataNav);

    renderCardDeck();
    updateAppCSS();
    iosDeviceFixes();

}

// Shows the cards in the chosen order, keeping the place in the list.
function renderCardDeck() {
    var page = $('#myReveiwVerses');
    var scrollPos = page.scrollTop();
    var template = Handlebars.compile($("#review-verses-template").html());
    var data = {
        verses: [],
        text: myReviewProperties,
        buckets: _.map(['daily', 'frequent', 'occasional', 'seldom'], function (bucketName) {
            return {value: bucketName, label: _.capitalize(bucketName)};
        })
    };

    createVerseData(data.verses);
    data.hasCustom = _.some(data.verses, 'custom');

    if (app.sortBibleVerse === true) {
        data.verses = _.sortBy(data.verses, 'bible_ref_id_start');
        data.verses = sortVerseList(data.verses);
    }

    Handlebars.registerHelper('numberOfReviewVerse', function () {
        return myReviewProperties.count.replace('{count}', verseBucketLengthAll());
    });

    page.html(template(data));
    chooseSegment(app.sortBibleVerse === true ? '#deckSortReference' : '#deckSortReview');
    showCardFrequencies();
    page.scrollTop(scrollPos);
}

// Fills in how often each card is reviewed. Moving a card to Daily can push another one to Frequent.
function showCardFrequencies() {
    var verses = [];
    var howOften = {};
    createVerseData(verses);
    verses.forEach(function (verse) {
        howOften[verse.id] = verse.howOften;
    });
    $('#myReveiwVerses .ml-deck-row').each(function () {
        var often = howOften[this.getAttribute('data-id')];
        if (often) {
            this.querySelector('.ml-ref-value').textContent = often;
            this.querySelector('select').value = often.toLowerCase();
        }
    });
}

function createVerseData(verses) {
    var verse, totalReviewVerses = [], showHowOftenOnly;
    app.userPreferences.verseBucket.daily = app.userPreferences.verseBucket.daily || [];
    app.userPreferences.verseBucket.frequent = app.userPreferences.verseBucket.frequent || [];
    app.userPreferences.verseBucket.occasional = app.userPreferences.verseBucket.occasional || [];
    app.userPreferences.verseBucket.seldom = app.userPreferences.verseBucket.seldom || [];

    totalReviewVerses = totalReviewVerses.concat(app.userPreferences.verseBucket.daily,
        app.userPreferences.verseBucket.frequent, app.userPreferences.verseBucket.occasional);
    app.userPreferences.verseBucket.daily = _.uniq(app.userPreferences.verseBucket.daily);
    app.userPreferences.verseBucket.daily.forEach(function (verseId) {
        verse = allVerses[sortedVerses[verseId]];
        if (verse) {
            verse.ID = verse.ID || verse.id;
            verse.custom = parseInt(verse.ID) > mlConstants.userVersesStartingIndex;
            verse.howOften = 'Daily';
            verses.push(verse);
        }
    });
    app.userPreferences.verseBucket.frequent = _.uniq(app.userPreferences.verseBucket.frequent)
    app.userPreferences.verseBucket.frequent.forEach(function (verseId) {
        verse = allVerses[sortedVerses[verseId]];
        if (verse) {
            verse.ID = verse.ID || verse.id;
            verse.custom = parseInt(verse.ID) > mlConstants.userVersesStartingIndex;

            verse.howOften = 'Frequent';
            verses.push(verse);
        } else {
            console.log('no verse found for id ' + verseId);
        }
    });
    app.userPreferences.verseBucket.occasional = _.uniq(app.userPreferences.verseBucket.occasional)
    app.userPreferences.verseBucket.occasional.forEach(function (verseId) {
        verse = allVerses[sortedVerses[verseId]];
        if (verse) {
            verse.ID = verse.ID || verse.id;
            verse.custom = parseInt(verse.ID) > mlConstants.userVersesStartingIndex;
            if (verse) {
                verse.howOften = 'Occasional';
                verses.push(verse);
            }
        }
    });

    app.userPreferences.verseBucket.seldom = _.uniq(app.userPreferences.verseBucket.seldom)
    app.userPreferences.verseBucket.seldom.forEach(function (verseId) {
        verse = allVerses[sortedVerses[verseId]];
        if (verse) {
            verse.ID = verse.ID || verse.id;
            verse.custom = parseInt(verse.ID) > mlConstants.userVersesStartingIndex;
            verse.howOften = 'Seldom';
            verses.push(verse);
        }
    });

}


function showVerseReview() {
//			if (checkVerseImage()) {
    setupNewVerseReviewPage();
    renderPreviewVerse();
    app.hints = 1;
    app.hintsIncrement = 1;

    mlShowPage('addNewVersePreview');
    $('.jsElCoreSave').removeAttr('disabled');
}

function updateCardDeck() {

    memlokServer.syncToServer(app.userPreferences, syncFromServerCB);

    displayMyReview();

}


function displayMyReview() {
    app.moveSelectId = '';
    app.dropSelectId = '';
    updateAppCSS();
    if (verseBucketLengthAll() > 0) {
        displayReviewProgress();
        mlShowPage('myReview');

    } else {
        BootstrapDialog.show({
            title: "NO VERSES",
            closable: false,
            message: 'You have no verses to review. Please choose a verse from the Topics or Bible verses',
            buttons: [{
                label: 'OK',
                cssClass: ' ui-btn-dialog-small btn-outline-memlok aleft',
                action: function (dialogItself) {
                    dialogItself.close();
                }
            }],
            draggable: true
        });

    }
    iosDeviceFixes();
}
