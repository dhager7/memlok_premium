/**
 * Created by delmarhager on 4/25/16.
 */

function androidNotificationMessage() {
    var message = "You must:\t\n" +
        "Go to Settings > Apps > MemLok > Alarms & Reminders\n" +
        "Make sure “Allow setting alarms and reminders” is toggled ON";
    var title = "Android Alarms";
    BootstrapDialog.show({
        title: title,
        message: message,
        draggable: true,
        buttons: [{
            label: 'CLOSE',
            cssClass: 'ui-btn-dialog-small btn-outline-memlok',
            action: function (dialogItself) {
                dialogItself.close();
            }
        }]
    })
}

function toggleRotationOnOff() {
    app.showSeldom = false;  //make sure we turn seldom view off it it is on
    app.userPreferences.rotation = $('#useRotateConfig').prop('checked');
    //   removeTodayDate();
    //   createTodayRotations();
    //   firstVerse();
    writeUserProfile();
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);

}

function showBibleVersion(version) {
    $('#bibleVersionConfig').text(mlConstants.bgversions[version]);
}

// Fills a list on the Preferences page and shows its value in the row under it.
function showPrefSelect(name, optionsHTML, value) {
    fillReferenceSelect('#' + name + 'Select', optionsHTML);
    $('#' + name + 'Select').val(value);
    $('#' + name + 'Text').text(value);
}

function setupGoConfig() {
    mlShowPage('config');
    var manSaysShow,
        topicReviewShow,
        setValue = 0,
        bibleVersion = 1,
        prompt,
        rotation,
        picture;

    if (app.os !== 'android') {
        $('#androidNotification').hide();
    }
    if (app.intro === false && licensed()) {

        bibleVersion = app.userPreferences.version;
        if (!bibleVersion) {
            app.userPreferences.version = 1;
        }
        if (typeof bibleVersion === 'string') {
            bibleVersion = parseInt(bibleVersion);
        }
        if (bibleVersion <= 0 || bibleVersion >= mlConstants.versions.length) {
            bibleVersion = 1;
        }

    } else {
        bibleVersion = 1;
    }

    if (app.license && (app.license.expired === 'true' || app.license.expired === true)) {
        bibleVersion = 1;
    }

    showBibleVersion(bibleVersion);

    if (app.online === true) {
        setValue = true;
    } else {
        setValue = false;
    }

    setConnectionValue(setValue);


    rotation = getPref('rotation');

    $('#useRotateConfig').prop('checked', rotation === 'true' || rotation === true);

    //$('input:radio[name=server-rotation-pref]')[setValue].checked = true;

    numberOfReviewDaysHtml();
    numberOfDailyCardsHtml();
    daysBetweenOccasionalHtml();
    numberOfOccasionalCardHtml();
    numberOfSeldomHtml();
    maximumCardsHtml(parseInt(getPref('dailyCardsPD') || mlConstants.dailyCardsPD));
    speakRateHtml();
    appearanceHtml();

    //$(".jsElServerRotation input[type='radio']").checkboxradio().checkboxradio("refresh");

    // $('input:radio[name=newsletter-pref]')[setValue].checked = true;
    //
    //
    // $(".jsElnewsletter input[type='radio']").checkboxradio().checkboxradio("refresh");

    try {
        cordova.plugins.notification.local.hasPermission(function (granted) {
            //           granted = true;
            if (granted) {
                $('#notifictionSet').hide();
                $('#reminderId').show();
                showMemorizeTime(app.userPreferences.alarm || "7:00AM");
            } else {
                $('#reminderId').hide();
                $('#notifictionSet').hide();
            }
        });
    } catch (e) {
        $('#reminderId').hide();
        $('#notifictionSet').hide();

    }
}

var dropDownStyle = 'style="height: 28px; width: 100px; display: flex; color: black; font-size: 24px;align-items: center;justify-content:center;"';

function callSystemDialogForLocalNotification() {


    cordova.plugins.notification.local.requestPermission(function (granted) {
        //           granted = true;
        if (granted) {
            $('#notifictionSet').hide();
            $('#reminderId').show();
            getMemorizeTime();
        } else {
            $('#reminderId').hide();
            $('#notifictionSet').show();
        }
    });


}

function numberOfDailyCardsHtml() {
    var maximumCardsPD = parseInt(getPref('maximumCardsPD') || mlConstants.maximumCardsPD);
    showPrefSelect('numberOfDailyCards', numberOptions(1, maximumCardsPD),
        getPref('dailyCardsPD') || mlConstants.dailyCardsPD);
}

function numberOfReviewDaysHtml() {
    showPrefSelect('numberOfReviewDays', numberOptions(1, 50),
        getPref('numberOfReviewDays') || mlConstants.numberOfReviewDays);
}

function speakRateHtml() {
    var speakRate = getPref('speakRate') || 'normal';
    var options = _.map(property.speakRates, function (label, rate) {
        return '<option value="' + rate + '">' + label + '</option>';
    }).join('');
    showPrefSelect('speakRate', options, speakRate);
    $('#speakRateText').text(property.speakRates[speakRate]);
}

function appearanceHtml() {
    var options = _.map(property.appearances, function (label, choice) {
        return '<option value="' + choice + '">' + label + '</option>';
    }).join('');
    showPrefSelect('appearance', options, mlTheme.getChoice());
    $('#appearanceText').text(property.appearances[mlTheme.getChoice()]);
}

function chooseAppearance(value) {
    $('#appearanceText').text(property.appearances[value]);
    mlTheme.setChoice(value);
}

function daysBetweenOccasionalHtml() {
    showPrefSelect('daysBetweenOccasional', numberOptions(1, 10),
        getPref('occasionalDays') || mlConstants.numOccasionalDays);
}

function numberOfOccasionalCardHtml() {
    var maximumCardsPD = parseInt(getPref('maximumCardsPD') || mlConstants.maximumCardsPD);
    var dailyCardsPD = parseInt(getPref('dailyCardsPD') || mlConstants.dailyCardsPD);
    var occasionalCardsMax = Math.max(maximumCardsPD - dailyCardsPD, 0);
    showPrefSelect('numberOccasionalCards', numberOptions(1, occasionalCardsMax),
        getPref('occasionalCards') || mlConstants.occasionalCards);
}

function numberOfSeldomHtml() {
    var seldomCardsMax = app.userPreferences.verseBucket.seldom.length - 1;
    if (seldomCardsMax <= 0) {
        seldomCardsMax = mlConstants.seldomCards;
    }
    showPrefSelect('numberSeldomCards', numberOptions(1, seldomCardsMax + 1),
        getPref('seldomCards') || mlConstants.seldomCards);
}

function maximumCardsHtml(start) {
    var posStart = parseInt(start);
    var options = numberOptions(posStart + 1, posStart + 100);
    var count = (getPref('maximumCardsPD') || mlConstants.maximumCardsPD);
    showPrefSelect('maximumCardsPD', options,
        getPref('maximumCardsPD') || getPref('maximumCardsPerDay') || mlConstants.maximumCardsPD);
    if (parseInt(count) <= posStart) {

        showPrefSelect('maximumCardsPD', options, posStart + 1);
        setPref('maximumCardsPD', posStart + 1);
        setPref('maximumCardsPerDay', posStart + 1);
        removeTodayDate();
        createTodayRotations();
        //       memlokServer.syncToServer(app.userPreferences, syncFromServerCB);

    }


}


function getMemorizeTimeStored() {
    var memorizeTime = app.userPreferences.alarm || "7:00AM";

    showMemorizeTime(memorizeTime);
    if (memorizeTime !== 'OFF') {
        setMemorizeTime(memorizeTime);
    } else {
        cordova.plugins.notification.local.cancelAll(function () {
        });
        cordova.plugins.notification.local.clearAll(function () {
        });

    }
}

// The reminder is saved like 7:00am. The phone's time picker needs 07:00.
function showMemorizeTime(time) {
    var momentTime = moment(time, 'h:mma');
    var hasTime = momentTime.isValid();
    $('#timePicker').val(hasTime ? momentTime.format('HH:mm') : '');
    $('#timePickerText').text(hasTime ? momentTime.format('h:mm A') : property.reminderOff);
}

// The time in the picker, or the saved one if the picker was cleared
function pickedMemorizeTime() {
    var time = $('#timePicker').val();
    if (!time) {
        return app.userPreferences.alarm || "7:00AM";
    }
    return moment(time, 'HH:mm').format('h:mma');
}

function getMemorizeTime() {
    var time = pickedMemorizeTime();
    app.userPreferences.alarm = time;
    writeUserProfile();
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);
    setMemorizeTime(time);
}

function ids() {
    cordova.plugins.notification.local.getIds(function (ids) {
        console.log(ids);
    });
}

function setMemorizeTime(time) {
//	if (time && time.length > 0 && (app.os === 'ios' || app.os === 'android')) {
    if (time && time.length > 0 && time !== 'OFF') {
        var momentTime = moment(time, 'hh.mm.a');
        var hour = momentTime.hour();
        var minute = momentTime.minute();
        if (app.os === 'ios' || app.os === 'android') {
            cordova.plugins.notification.local.hasPermission(function (granted) {
                ids();
                if (granted) {
                    cordova.plugins.notification.local.cancelAll(
                        cordova.plugins.notification.local.clearAll(function () {
                                ids();
                                cordova.plugins.notification.local.schedule({
                                        id: 1,
                                        title: "MemLok reminder. Let's go!",
                                        trigger: {every: {hour: hour, minute: minute}},
                                        smallIcon: "www//favicon.ico",
                                    }
                                )
                            }
                        )
                    )
                } else {
                    cordova.plugins.notification.local.cancel(1);
                    cordova.plugins.notification.local.clear(1);
                }
            });
        }
    }
}


function updateVerseBucket(prefs, count) {
    var bucket = prefs.verseBucket, cardId;
    while (bucket.daily.length > count) {
        cardId = bucket.daily.pop();
        if (cardId) {
            bucket.frequent.unshift();
            app.userPreferences.syncToken = moment().format();
        }
    }

}

function renderNumDailyCards(value) {
    $("#numberOfDailyCardsText").text(value);
    setPref('dailyCardsPD', value);
    maximumCardsHtml(parseInt(value));
    updateVerseBucket(app.userPreferences, parseInt(value));
    //removeTodayDate();
    //createTodayRotations();

    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);


}

function renderReviewDays(value) {
    $("#numberOfReviewDaysText").text(value);
    setPref('numberOfReviewDays', value);
    writeUserProfile();
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);
}

function chooseSpeakRate(value) {
    $("#speakRateText").text(property.speakRates[value]);

    setPref('speakRate', value);
//	updateVerseBucket(app.userPreferences, parseInt(value));
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);


}

function renderOccasionalDays(value) {
    $("#daysBetweenOccasionalText").text(value);
    setPref('occasionalDays', value);

    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeCB);
}

function renderNumberOfOccasionalCards(value) {
    $("#numberOccasionalCardsText").text(value);
    setPref('occasionalCards', value);
    syncUser();
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeUpdateCB);
}

function renderNumberOfSeldomCards(value) {
    $("#numberSeldomCardsText").text(value);
    setPref('seldomCards', value);
    memlokServer.syncToServer(app.userPreferences, syncFromServerHomeUpdateCB);
}

function renderMaximumCardsPD(value) {
    $("#maximumCardsPDText").text(value);
    setPref('maximumCardsPD', value);
    setPref('maximumCardsPerDay', value);
    numberOfOccasionalCardHtml();
    writeUserProfile();
    app.forceReviewUpdate = true;
    memlokServer.syncToServer(app.userPreferences, function (rObj) {
        syncFromServerHomeCB(rObj);
        removeTodayDate();
        createTodayRotations();
    });

}

function removeTodayDate() {
    var todayDate = getMemLokDate();
    _.pull(app.userPreferences.allReviewDays, todayDate);
}


function jsversions1() {
    var data = {};
    data.title = "PREFERENCES";
    data.template = '#nav-header-version-1-template';
    data.location = '#versions-1-header';
    renderNavHeader(data);
    iosDeviceFixes();
    $('#upgrade').hide();
    mlShowPage('versions-1');
    iosDeviceFixes();
}

