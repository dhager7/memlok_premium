/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 11/28/13
 * Time: 5:51 PM
 * To change this template use File | Settings | File Templates.
 */

var fileName = "someFileName.pdf";
var mime = "application/pdf";
var dataBlob = null;
var filePath = '';

function writeFile(fileEntry, dataBlob) {
    // Create a FileWriter object for our FileEntry.
    // This code is taken directly from the cordova-plugin-file documentation
    fileEntry.createWriter(function (fileWriter) {

        fileWriter.onwriteend = function () {
            console.log("Successful file write...");
            pdf.fromURL(filePath + '/' + fileName, {
                documentsize: 'a4',
                landscape: 'portrait',
                type: 'share'
            });
        };

        fileWriter.onerror = function (e) {
            console.log("Failed file write: " + e.toString());
        };

        fileWriter.write(dataBlob);
    });
}


function restoreResetUser(returnObj) {
    setupUserProfile(returnObj);
    if (app.os === 'ios' && app.appleRestore === true) {
        app.appleRestore = false;
        this.restorePurchases();

    }
//	firstVerse();
    //	mlShowPage('main');
}


function syncFromServerWaitingCB(rObj) {
    syncFromServerCB(rObj);
    prepareWaitingList();
}

function syncFromServerHomeUpdateCB(rObj) {

    syncFromServerCB(rObj);
    setupReviewFlow(setupVerseListForReview());
    renderReviewHome(false);
}

function syncFromServerHomeCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    cleanVerseBucket(app.userPreferences);
    app.userPreferences.generalMessage = app.userPreferences.generalMessage || true;
    writeUserProfile();

//    setupReviewFlow(setupVerseListForReview());
//    renderReviewHome(false);
}

function cleanVerseBucket(prefs) {
    fillOutVerseBucket(prefs);
    _.forEach(prefs.verseBucket, function (bucket) {
        _.pull(bucket, "");
        _.pull(bucket, "NaN");
    })
}

function syncFromServerCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    cleanVerseBucket(app.userPreferences);
    app.userPreferences.generalMessage = app.userPreferences.generalMessage || true;
    writeUserProfile();
    setupAppReview();

}

function syncFromServerNewReviewCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    cleanVerseBucket(app.userPreferences);
//    app.userPreferences.todayRotation.date = getMemLokDate();
    app.userPreferences.generalMessage = app.userPreferences.generalMessage || true;
    writeUserProfile();

}

function syncFromServerCardsCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    writeUserProfile();
    displayMyReview();
}

function syncFromServerUpdateCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    writeUserProfile();
    displayReviewProgress();
    redisplayCardPage();
}

function syncFromServerBucketChangeCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    writeUserProfile();

}

function syncFromServerFromReviewCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    app.userPreferences.generalMessage = app.userPreferences.generalMessage || true;
    writeUserProfile();
    renderReviewHome();
}

function syncToServerRotationCB(rObj) {
    app.userPreferences = _.cloneDeep(rObj.prefs);
    writeUserProfile();
    setupReviewFlow(setupVerseListForReview());
}

function initialSetup(returnArray) {
    if (returnArray) {
        window.localStorage.setItem('userVerses', JSON.stringify(returnArray));
//	machineHasLicense(machineHasLicenseSuccessCB, userHasLicense);
        memlokServer.isOnlineEx(function () {
  /*              memlokServer.getImages(function () {
                    app.startupFinishedExt = true;
                    finishAppInit();
                }, memlokAlert);
 */
                app.startupFinishedExt = true;
                finishAppInit();
            },
            function () {
            }
        );


    }

}

function setUserVersesLocal(returnArray) {
    if (returnArray) {
        window.localStorage.setItem('userVerses', JSON.stringify(returnArray));
    }
}

function getServerUserInfo(successCB) {
    if (!successCB) {
        successCB = memlokServer.syncReviewPageCB;
    }
    memlokServer.syncFromServer(app.userPreferences.userId, app.userPreferences.password,
        successCB, loginErrorHandling);
}

function setUserPage() {
    if (mldisplay.reviewVerseFlow.length > 0) {
        mldisplay.reviewVerseFlowPos = 0;
        app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
    }
}


function addNewVerseToUserCards(verse) {
    if (!verse) {
        verse = app.editVerse;
    }
    verse.bible_id = parseInt(verse.bible_id);
    setUpVerseReference(verse);

    allVerses = _.reject(allVerses, function (aVerse) {
        return aVerse.ID === verse.ID;
    });
    addNewVerseToLocalStorage(verse);
    userVerses = userVerses.concat(verse);
    setupUpSearchArray();
    memlokDB.getTopics();
}

function saveToReviewAddCB(returnObject) {
    app.editVerse.ID = app.editVerse.id = parseInt(returnObject.lastID);
    app.verse = _.cloneDeep(app.editVerse);
    addNewVerseToUserCards(returnObject);
    addingCardToMemoryList(app.editVerse.id);
    mldisplay.reviewVerseFlowPos = 0;
    app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
    renderEditUserVerses();
    //renderTextCard(app.verse);
    renderImageCard(app.verse);

}

function saveToReviewCB(returnObject) {
    saveToReviewAddCB(returnObject);
    app.browserHistory = ['review'];
    mlShowPage('review');
}

function saveToMainListCB(returnObject) {
    app.editVerse.ID = app.editVerse.id = returnObject.lastID;
    addNewVerseToUserCards(returnObject);
    renderEditUserVerses();
    if (app.coreEdit === true) {
        BootstrapDialog.alert('The verse has been updated. You can select the Revert button to get the original back');
    } else {
        BootstrapDialog.alert(property.verseSaved);
    }
    app.coreEdit = false;
}


function saveToMainListCopyCB(returnObject) {
    returnObject.bible_id = parseInt(returnObject.bible_id);
    addNewVerseToUserCards(returnObject);
    memlokAlert(property.copyMade + generateReference(returnObject));
}


function saveToWaitingCB(returnObject) {
    app.editVerse = _.cloneDeep(returnObject);
    addNewVerseToUserCards(returnObject);
    addToWaitingListSync(app.editVerse.ID);
    renderEditUserVerses();
    BootstrapDialog.alert(property.verseSaved);
    app.resetNewCardSaveButtons();
}

function removeLocalLicense(userEmail) {
    var license = getDeviceLicense();
    if (license && license.email === userEmail) {
        removeLicense();
        $('.jsTryPremium').html(HTMLProperties.HTMLTryPremium);
    }
    if (!license) {
        $('.jsTryPremium').html(HTMLProperties.HTMLTryPremium);
    }
    prepareMainPage();
}

function removeLocalUserLicense(userEmail) {
    delete (app.userPreferences.license);
    writeUserProfile();
    mlConsoleLog('removeLocalUserLicense');
    //memlokServer.syncToServer(app.userPreferences, syncFromServerCB);
    $('.jsTryPremium').html(HTMLProperties.HTMLTryPremium);
}

function removeLicense() {
    window.localStorage.removeItem("machineLicense");
}

function addMachineLicense(license) {
    window.localStorage.setItem("machineLicense", license);
}


function updateAllVerses(verse) {
    var pos = _.findIndex(allVerses, function (o) {
        return o.id === verse.id;
    });
    var posOrig = _.findIndex(allVersesOrig, function (o) {
        return o.id === verse.id;
    });
    allVerses[pos] = _.cloneDeep(allVersesOrig[posOrig]);
    pos = _.findIndex(userVerses, function (o) {
        return o.id === verse.id;
    })
    _.pullAt(userVerses, pos );
    setupUpSearchArray()
}


function updateCoreVerse(verse) {
    var pos = _.findIndex(allVerses, function (o) {
        return o.id === verse.id;
    });

    if (pos >= 0) {
        allVerses[pos] = _.cloneDeep(verse);
    }
    return pos;
}


function initializeUserProfile(returnObj) {
    setupUpSearchArray();


    clearGameResults();
    initializeUserInfo(returnObj);
    if (!app.userPreferences.verseBucket) {
        setupVerseBucket(app.userPreferences);
    }
    app.getVerses();
    if (app.online === true) {
        removeLicense();
        userHasLicense();
    }
    setLicenseTitle();
    app.licenseUserList = [];
    app.email = app.userPreferences.userId;
    app.userId = app.userPreferences.userId;
    app.password = app.userPreferences.password;
    app.licenseUserList = [];
}

function setupAppReview() {
    if (app.userPreferences.userId !== null && app.online === true) {
//		if (app.userPreferences.userId ) {
//		app.userPreferences.hideReview = app.userPreferences.hideReview || false;
        if (app.userPreferences.hideReview === 'true') {
            $('.jsElCustomerReview').hide();
        } else {
            if (app.userPreferences.allReviewDays && app.userPreferences.allReviewDays.length % parseInt(app.userPreferences.numberOfReviewDays) === 0) {
                $('.jsElCustomerReview').show();
            } else {
                $('.jsElCustomerReview').hide();
            }
        }
    } else {
        $('.jsElCustomerReview').hide();
    }
}

function setupUserProfile(returnObj) {
    initializeUserProfile(returnObj);
    $('.jsElAppNewUser').hide();
    $('.jsElAppOldUser').show();
    app.phase2();
    setupAppReview();
//	goToMain();
    flipInPlace('picture');
}

function storeUserVerses(verses) {
    var storedVerses = JSON.stringify(verses);
    if (storedVerses.length < 500000) {
        window.localStorage.setItem('userVerses', verses);
    } else {
        window.localStorage.setItem('userVerses', '[]');
    }
}

function verseIsValid(verse) {
    if (!verse.hasOwnProperty('id')) return false;
    return true;
}

function addUserVerses(verses) {
    setupUpSearchArray();
    _.forEach(verses, function (verse) {

        if (verseIsValid(verse) === true) {
            verse.ID = verse.ID || verse.id;
            verse.ID = parseInt(verse.ID);
            verse.id = verse.ID;
            /*
                    var rIndex = _.findIndex(allVerses, {'id': verse.ID});
                    if (rIndex < mlConstants.userVersesStartingIndex) {
                        _.pullAt(allVerses, rIndex);
                    }
            */
            verse.lang = verse.lang || 'en';
            verse.split = (verse.split === "true");
            verse.share = (verse.share === "1");
            if (verse.ID < 100000) {
                verse.userModified = true;
            }
            verse.picture_id = parseInt(verse.picture_id);
            if (verse.userId === app.userId && parseInt(verse.picture_id) > 10000) {
             //   memlokServer.getImage(verse.picture_id);
            }

            verse.verse = parseInt(verse.verse);
            verse.bible_id = parseInt(verse.bible_id);
            verse.bible_ref_id_end = parseInt(verse.bible_ref_id_end);
            verse.bible_ref_id_start = parseInt(verse.bible_ref_id_start);
            verse.chapter = parseInt(verse.chapter);
            verse.verse = parseInt(verse.verse);
            verse.verseEnd = parseInt(verse.verseEnd);
            verse.secondVerseImage = setSecondImage(verse);
            verse.custom = true;

            verse.notShared = (verse.userId === app.userPreferences.userId);

            var pos = updateCoreVerse(verse);
            if (pos < 0) {
                userVerses.push(verse); //user verses are globally defined
            }
        }

    });
    setupUpSearchArray();
   // memlokDB.getTopics();
}

function storeUserImages(images) {
    var storedImages = JSON.stringify(images);
    if (storedImages.length < 1000000) {
        window.localStorage.setItem('userImages', storedImages);
    } else {
        //console.log('storeImages length = ' + storedImages.length);
        window.localStorage.setItem('userImages', '[]');
    }
}

function addUserImages(images) {
    var pos = 0;
    resetStockImages();

    while (pos < images.length) {
        images[pos].id = parseInt(images[pos].id);
        app.images.push(images[pos].id);
        app.imageMax = app.images.length - 1;
        app.numStoredImages = app.images.length;
        app.userImages[images[pos].id] = images[pos].content;
        pos++;
    }
    app.imageList = _.clone(app.images);
}

function featureNotAvailable(message) {
    BootstrapDialog.show({
            title: 'FEATURE NOT AVAILABLE',
            closable: false,
            message: message,
            buttons: [{
                label: 'Close',
                cssClass: 'btn-primary ui-btn-dialog-small btn-outline-memlok aleft',
                action: function (dialogRef) {
                    dialogRef.close();
                }

            },

                {
                    label: 'Upgrade',
                    cssClass: 'btn-primary ui-btn-dialog-small btn-outline-memlok aleft',
                    action: function (dialogRef) {
                        dialogRef.close();
                        upgradeApp();
                    }
                }
            ]

        }
    );
}
function showGenerateImageWorking(working) {
    $('#generateImageWorking').toggle(working);
    $('#generateImageBtn').prop('disabled', working);
}

// Explains user:, memlok: and scene:. Coming back returns to the same place on the image page.
function showImagePrefixHelp() {
    var top = window.pageYOffset;
    $('#addNewVerseImage').one('pageshow', function () {
        window.scrollTo(0, top);
    });
    mlShowPage('imagePrefixHelp');
}

function generateImage(){
    let versePrompt = $("#versePrompt").val().trim();
    // memlok:, scene: or user: goes in front of the prompt
    versePrompt = $('#imagePrefix .ml-segment-on').attr('data-prefix') + ' ' + versePrompt;
    let reference = generateReference(app.editVerse);
    if (app.online === true) {
        showGenerateImageWorking(true);
    }
    memlokServer.generateImageFromPrompt (reference, versePrompt, function (dataURL) {
            showGenerateImageWorking(false);
            confirmSaveGeneratedImage(dataURL);
          },
        () => {
            showGenerateImageWorking(false);
            alert('error generating image');
        })

//    memlokServer.writeImage(dataURL, 0)
}

function importImageFinish(imageId) {
    $('#imagesImport').collapse('hide');
    BootstrapDialog.show({
        title: 'IMAGE ADDED',
        closable: false,
        message: property.imageSaved,
        buttons: [{
            label: 'OK',
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft',
            action: function (dialogRef) {
                dialogRef.close();
                mlShowPage(browserHistoryBack());
                userChooseImage(imageId);
                viewUserImages(true); //Update the imported images display
            }
        }],
        draggable: true
    });
}

// Show the generated image and only import it if the user wants to keep it
function confirmSaveGeneratedImage(imageData) {
    var imageSrc = imageData.indexOf('data:') === 0 ? imageData : 'data:image/webp;base64,' + imageData;
    var message = $('<div class="text-center"></div>');
    message.append($('<img style="max-width: 100%; max-height: 50vh;">').attr('src', imageSrc));
    message.append($('<p class="userFontSize mt-2 mb-0"></p>').text(property.saveGeneratedImage));
    BootstrapDialog.show({
        title: 'IMAGE GENERATED',
        closable: false,
        message: message,
        buttons: [{
            label: 'SAVE',
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft',
            action: function (dialogRef) {
                dialogRef.close();
                showGenerateImageWorking(true);
                memlokServer.writeImage(imageData, 0, generateImageFinish, function () {
                    showGenerateImageWorking(false);
                    alert('error saving image');
                });
            }
        }, {
            label: 'CANCEL',
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft',
            action: function (dialogRef) {
                dialogRef.close();
            }
        }],
        draggable: true
    });
}

function generateImageFinish(imageId) {
    showGenerateImageWorking(false);
    userChooseImage(imageId);
    viewUserImages(true); //Update the imported images display
}

var memlokServer = {

    serverPort: 'https://memlokapp.com:443',
    imageServerPort: 'https://stbaserver.com:8089',
    callback: null,

    getNewFeatures: function ( buildVersion, successCB) {
        let version = buildVersion.substring(0, buildVersion.lastIndexOf("."));

        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/features/" + version,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (features) {
                    if (features) {
                        if (successCB) {
                            successCB(features);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }
    },
    generateImageFromPrompt: function (reference, prompt, successCB, errorCB) {
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/generate/image/" + reference+ '/' + encodeURIComponent(prompt), // keeps the line breaks
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(thrownError);
                    }
                },
                success: function (returnJSON) {
                    mlLoading('hide');
                    if (returnJSON.error) {
                        if (errorCB) {
                            errorCB(returnJSON.error);
                        }
                        return;
                    }
                    if (successCB) {
                        successCB(returnJSON);
                    }
                }
            })
        }
    },

    getUpdates: function ( successCB) {

        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/features/" + 'update',
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (features) {
                    if (features) {
                        if (successCB) {
                            successCB(features);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }
    },
    getLastdailymessages: function (successCB) {
        var urlString = this.serverPort + "/lastdailymessages";

        if (app.userId && app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: urlString,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    mlConsoleLog('get last daily messages error');
                }, success: function (messages) {
                    if (successCB) {
                        successCB(messages, 5);
                    } else {
                        app.lastDailyMessages = messages;
                    }
                    mlLoading('hide');
                }
            });
        }

    },

    getVerses: function (book, chapter, verses, version, successCB) {
        var urlString = this.serverPort + "/verses/" + book + "/" + chapter + "/" + verses + "/" + version;
        if (!verses) {
            urlString = this.serverPort + "/verses/chapter/" + book + "/" + chapter + "/" + version;
        }
        if (app.userId && app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: urlString,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    mlConsoleLog('get verse error');
                }, success: function (verseText) {
                    if (successCB) {
                        successCB(verseText);
                    }
                    mlLoading('hide');
                }
            });
        } else {
            finishAppInit();
        }

    },

    getTopicList: function (successCB, errorCB) {
        //console.log('*************getUserVerses');
        if (app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/topiclist",
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(xhr, ajaxOptions, thrownError);
                    }
                }, success: function (returnArray) {
                    mlLoading('hide');

                    if (successCB) {
                        successCB(returnArray);
                    }
                }
            });
        } else {
            //console.log('*************read user verses offline');
            offLineDialog();
            finishAppInit();
        }

    },

    getTopicVerses: function (topic, versionId, successCB, errorCB) {
        //console.log('*************getUserVerses');
        topic = encodeURIComponent(topic);
        versionId = versionId || 1;
        var userId = app.userId || 'none';
        if (userId && app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/topic/" + topic + "/" + versionId + "/" + app.userId,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(xhr, ajaxOptions, thrownError);
                    }
                }, success: function (returnArray) {
                    mlLoading('hide');

                    if (successCB) {
                        successCB(returnArray);
                    }
                }
            });
        } else {
            //console.log('*************read user verses offline');
            offLineDialog();
            finishAppInit();
        }

    },
    getNLTexplainations: function (successCB, errorCB) {
        //console.log('*************getUserVerses');
        if (app.userId && app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/nltexplainations/",
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(xhr, ajaxOptions, thrownError);
                    }
                }, success: function (returnArray) {
                    mlLoading('hide');

                    if (successCB) {
                        successCB(returnArray);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }

    },

    getTopics: function (successCB, errorCB) {
        //console.log('*************getUserVerses');
        if (app.userId && app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/topics/" + app.userId,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(xhr, ajaxOptions, thrownError);
                    }
                }, success: function (returnArray) {
                    mlLoading('hide');

                    if (successCB) {
                        successCB(returnArray);
                    }
                }
            });
        } else {
            //console.log('*************read user verses offline');
            if (app.online === false) {
                offLineDialog();
            }
 //           $('#no-topics-off-line').html('The app is offline');
            //          finishAppInit();
        }

    },
    todayVerses: function (prefs, forceUpdate, successCB, errorCB) {
        function getRandomInt(min, max) {
            return Math.floor(Math.random() * (max - min)) + min;
        }
        if (app.online === true) {
            let appSync = moment().format();
  /*          if (app.addTime === undefined) {
                app.addTime = 0;
            } else {
                app.addTime = app.addTime + 1;
            }
            app.updateTime = true;
           if (app.updateTime && app.updateTime === true) {
                appSync = moment().add(app.addTime, 'day').format();
            }
*/
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/reviewverses/" + encodeURIComponent(prefs.userId)+ "/" + encodeURIComponent(appSync) + "/" +  encodeURIComponent(forceUpdate),
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(thrownError);
                    } else {


                    }
                    app.forceReviewUpdate = false;
                },
                success: function (verses) {
                    mlLoading('hide');
                    updateReviewVerseBucket(verses);
                    if (successCB) {
                        successCB(verses);
                    }
                    app.forceReviewUpdate = false;
                }
            });
        } else {
            //console.log('*************read user verses offline');
            offLineDialog();
            finishAppInit();
        }
    },
    seldomVerses: function (prefs, successCB, errorCB) {
        if (app.online === true) {
            if (app.seldomReviewPos == 0) {
                mlLoading('show');
                $.ajax({
                    timeout: app.timeout,
                    url: this.serverPort + "/reviewseldomverses/" + app.userPreferences.userId + "/" + moment().format(),
                    type: 'GET',
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        mlLoading('hide');
                        if (errorCB) {
                            errorCB(xhr, ajaxOptions, thrownError);
                        } else {


                        }
                        app.forceReviewUpdate = false;
                    },
                    success: function (verses) {
                        mlLoading('hide');
                        app.forceReviewUpdate = false;
                        if (successCB) {
                            successCB(verses);
                        }
                    }
                });
            }  else {
                let verses = app.userPreferences.verseBucket.seldom;
                if (successCB) {
                    successCB(verses);
                }

            }
        } else {
            //console.log('*************read user verses offline');
            offLineDialog();
            finishAppInit();
        }
    },
    getUserVerses: function (userid, password, successCB, errorCB) {
        //console.log('*************getUserVerses');
        if (userid && app.online === true) {
//			alert('get user verses');
            mlLoading('show');
//			alert('get user verses2');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verses/" + encodeURIComponent(userid),
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errorCB) {
                        errorCB(xhr, ajaxOptions, thrownError);
                    } else {

                        mlConsoleLog('get User verses error');
//					loginErrorHandling(xhr);

                        var storedUserVerses = JSON.parse(window.localStorage.getItem('userVerses'));
                        storedUserVerses = resetVerses(storedUserVerses);
                        _.forEach(storedUserVerses, function (verse) {
                            userVerses.push(verse);
                        });
//					slowNetworkCommunication();
//						finishAppInit();
                    }
                }, success: function (returnArray) {
                    mlLoading('hide');

                    addUserVerses(returnArray);
                    storeUserVerses(returnArray);
                    userVerses = returnArray;
                    setupUpSearchArray();
                    if (successCB) {
                        successCB(returnArray);
                    }

                    setHomeHeading();
                }
            });
        } else {
            //console.log('*************read user verses offline');
            offLineDialog();
            finishAppInit();
        }

    },

    addTopic: function (topic, successCB, errorCB) {
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/topic/' + topic + '/' + app.userPreferences.userId,
                type: 'PUT',
                data: topic,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    if (app.online === true) {
                        memlokAlert(property.cannotConnetToServer, property.addVerse);
                        app.online = false;
                    } else {
                        memlokAlert(property.cannotAddVerse);
                    }
                    mlLoading('hide');

                }, success: function (returnObject) {
                    mlConsoleLog('topic added = ' + JSON.stringify(returnObject));
                    if (returnObject.errmsg) {
                        memlokAlert(property.cannotAddVerse + " " + returnObject.errmsg);
                    } else {
                        app.userSession.allTopics.push(topic);
                        app.userSession.allTopics = _.sort(_.uniq(app.userSession.allTopics));
                    }
                    mlLoading('hide');

                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },
    addVerse: function (aVerse, saveCB) {
        var verse = _.cloneDeep(aVerse);
        verse.sourceID = verse.ID;
        verse.id = null;
        verse.ID = null;
        delete verse._id;
        verse.userId = app.userPreferences.userId;
        if (app.online === true) {
            memlokServer.action({
                    action: 'addVerse'
                }
            );
            this.addTopic(verse.topic)
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verse", dataType: "JSON", type: 'POST',
                data: verse,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    if (app.online === true) {
                        memlokAlert(property.cannotConnetToServer, property.addVerse);
                        app.online = false;
                    } else {
                        memlokAlert(property.cannotAddVerse);
                    }
                    mlLoading('hide');

                }, success: function (returnObject) {
                    mlConsoleLog('verse added = ' + JSON.stringify(returnObject));
                    if (returnObject.errmsg) {
                        memlokAlert(property.cannotAddVerse + " " + returnObject.errmsg);
                    } else {
                        if (saveCB) {
                            returnObject.notShared = true;
                            saveCB(returnObject);
                        }
                    }
                    mlLoading('hide');

                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    addReplaceUserCoreVerse: function (successCB) {

        var verse = _.cloneDeep(app.editVerse);
        this.addTopic(verse.topic)
        if (!verse._id || verse._id === "") {
            delete (verse._id);
        }
        verse.ID = verse.ID || verse.id;
        verse.ID = parseInt(verse.ID);
        verse.id = verse.ID;
        verse.userId = app.userPreferences.userId;
        verse.userModified = true;


        if (app.online) {
            memlokServer.action({
                    action: 'replaceCore'
                }
            );
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verse/" + app.userPreferences.userId, dataType: "JSON", type: 'POST',
                data: verse,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    if (xhr.statusText.indexOf("error") >= 0) {
                        if (app.online === true) {
                            memlokAlert(property.cannotConnetToServer, property.addVerse);
                            app.online = false;
                        }


                    } else {
                        memlokAlert(property.cannotAddVerse);
                    }
                    mlLoading('hide');

                }, success: function (returnObject) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject, verse);
                    }


                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    removeVerseFromUserLists: function (id) {
//		mlConsoleLog('allVerses.length = ' + allVerses.length);
        allVerses = _.reject(allVerses, function (aVerse) {
            return aVerse.id === id;
        });
        userVerses = _.reject(userVerses, function (aVerse) {
            return aVerse.id === id;
        });
        removeVerseFromLocalStorage(id);

        deleteVerseFromMemory(id);
        setupUpSearchArray();
        memlokDB.getTopics();
        renderEditUserVerses();
        renderTextCardDisplay(app.verse);
        renderImageCardDisplay(app.verse);
        firstVerse();
    },


    deleteVerse: function (id, displayPage) {
        mlLoading('show');
        if (app.online === true) {

            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verse/" + id + "/userid/" + encodeURIComponent(app.userPreferences.userId),
                dataType: "JSON",
                type: 'delete',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (xhr.statusText.indexOf("error") >= 0) {
                        if (app.online === true) {
                            memlokAlert(property.cannotConnetToServer, property.addVerse);
                            app.online = false;
                        }


                        slowNetworkCommunication();
                    } else {
                        // Will delete the verse locally even if there is an error
                        memlokServer.removeVerseFromUserLists(id);

                        mlShowPage('editUserNewVerse');
                    }
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    memlokServer.removeVerseFromUserLists(id);
                    renderEditUserVerses();
                    if (displayPage) {

                        mlShowPage(displayPage);
                    } else {
                        firstVerse();
                        mlShowPage('review');
                    }

                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    deleteAccount: function (userId, password) {
        mlLoading('show');

        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/deleteaccount/dbid/" + userId + "/password/" + password,
                dataType: "JSON",
                type: 'post',
                data: '',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (xhr.statusText.indexOf("error") >= 0) {
                        if (app.online === true) {
                            memlokAlert(property.cannotConnetToServer, property.addVerse);
                            app.online = false;
                        }

                        slowNetworkCommunication();
                    }
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    if (returnObject.deletedCount === 1) {
                        BootstrapDialog.show({
                            title: 'ACCOUNT DELETED',
                            closable: false,
                            message: "Thank you for using MemLok.",
                            buttons: [
                                {
                                    label: 'OK',
                                    action: function (dialogItself) {
                                        dialogItself.close();
                                        signOff();

                                    }
                                }

                            ],
                            draggable: true,
                            closable: false,

                        });
                    } else {
                        BootstrapDialog.show({
                            title: 'ACCOUNT NOT DELETED',
                            message: "You must have entered the wrong password.",
                            buttons: [
                                {
                                    label: 'OK',
                                    action: function (dialogItself) {
                                        dialogItself.close();


                                    }
                                }

                            ],
                            draggable: true,
                            closable: false,

                        });

                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },
    deleteUserVerse: function (verse) {
        mlLoading('show');

        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userverse/",
                dataType: "JSON",
                type: 'delete',
                data: verse,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (xhr.statusText.indexOf("error") >= 0) {
                        if (app.online === true) {
                            memlokAlert(property.cannotConnetToServer, property.addVerse);
                            app.online = false;
                        }

                        slowNetworkCommunication();
                    } else {
                        // Will delete the verse locally even if there is an error

                        mlShowPage('editUserNewVerse');
                    }
                },
                success: function (returnObject) {
                    mlLoading('hide');

                    updateAllVerses(verse);
                    memlokDB.getTopics();
                    displayCurrentList();
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    editVerse: function (editVerse, successCB) {
        editVerse.userId = app.userPreferences.userId;
        editVerse.share = 1;
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verse",
                dataType: "JSON",
                type: 'PUT',
                data: editVerse,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    if (xhr.statusText.indexOf("error") >= 0) {
                        if (app.online === true) {
                            memlokAlert(property.cannotConnetToServer, property.addVerse);
                            app.online = false;
                        }


                        slowNetworkCommunication();
                    } else {
                        memlokAlert(property.cannotAddVerse);
                    }
                    mlLoading('hide');
                },
                success: function (returnObject) {

                    returnObject.ID = parseInt(returnObject.ID) || parseInt(returnObject.id);
                    returnObject.id = parseInt(returnObject.ID);
                    setUpVerseReference(returnObject);
                    updatedVerseToLocalStorage(returnObject);
                    userVerses = _.reject(userVerses, function (aVerse) {
                        return parseInt(aVerse.id) === returnObject.id;
                    });
                    userVerses.push(_.cloneDeep(returnObject));
                    setupUpSearchArray();
                    memlokDB.getTopics();
 //                   mldisplay.reviewVerseFlowPos = 0;
//					app.verse = memlokDB.getVerse(mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos]);
                    renderEditUserVerses();
                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }

            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    registerMarketing: function (userId) {
        var userEmail;
        if (app.online === true) {
            if (userId) {
                userEmail = userId;
            } else {
                userEmail = app.userId;
            }


            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/register/" + userEmail + '/purchased',
                dataType: "JSON",
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (returnObject) {
                    mlLoading('hide');
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },


    getFeatures: function (successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/features",
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (features) {
                    if (features) {
                        if (successCB) {
                            successCB(features);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }

    },
    getFeature: function (feature, successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/features/" + feature,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (features) {
                    if (features) {
                        if (successCB) {
                            successCB(features);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }

    },

    getUserVerse: function (id, successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userverse/" + id,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (verse) {
                    if (verse) {
                        if (successCB) {
                            successCB(verse);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }

    },

    getNote: function (userInfo, successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/note",
                dataType: "JSON",
                type: 'POST',
                data: userInfo,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (note) {
                    if (note) {
                        note.hasNote = true;
                        note.content = _.trim(note.content);
                        successCB(note);
                    } else {

                        successCB({verseId: userInfo.verseId, content: '', hasNote: false});
                    }
                }
            });
        } else {
            BootstrapDialog.show({
                title: 'Offline',
                message: "You are offline! \nYou cannot edit notes and your review will not be saved.",
                buttons: [
                    {
                        label: 'OK',
                        action: function (dialogItself) {
                            dialogItself.close();


                        }
                    }

                ],
                draggable: true,
                closable: false,

            });

        }

    },


    createNote: function (userInfo, successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/note",
                dataType: "JSON",
                type: 'PUT',
                data: userInfo,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (note) {
                    if (note) {
                        if (successCB) {
                            successCB(note);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }

    },


    reviewdays: function (userId, successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/reviewdays/" + userId + "/" + encodeURIComponent(moment().format()),
                dataType: "JSON",
                type: 'POST',
                data: {},
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (reviewDays) {
                    if (reviewDays) {
                        if (successCB) {
                            successCB(reviewDays);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }

    },

    updateNote: function (userInfo, successCB, failCB) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/update/note",
                dataType: "JSON",
                type: 'POST',
                data: userInfo,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    app.online = false;
                },
                success: function (note) {
                    if (note) {
                        if (successCB) {
                            successCB(note);
                        }
                    } else {

                        if (failCB) {
                            failCB();
                        }
                    }
                }
            });
        }

    },


    licenseGroup: function (successCB, showDialog) {
        var userEmail;

        /*		if (!app.license || app.license === null || app.license.expired === true || app.license.sku === 'evaluation') {
                    if (showDialog && showDialog !== false )  {
                        featureNotAvailable('Feature requires upgrade');
                    }
                    return;
                }
                if (app.online === true && app.license && app.license !== null && (app.license.email === app.license.owner))*/
        {
            mlLoading('show');
            if (!app.license || app.license === null) {
                userEmail = app.email;
            } else {
                userEmail = app.license.email;
            }
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/licensegroup/" + encodeURIComponent(userEmail) + '/' + encodeURIComponent(app.password),
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (successCB) {

                        successCB();
                    }
                },
                success: function (users) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(users);
                    }
                }
            });
        }
        /*else {
                   if (app.online === false) {
                       offLineDialog();
                   }
               }*/
    },

    addTolicenseGroup: function (email, successCB) {
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/license/" + encodeURIComponent(email) + '/' + encodeURIComponent(app.license.email) + '/' + encodeURIComponent(app.password),
                dataType: "JSON",
                type: 'PUT',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (results) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(results);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    removeFromlicenseGroup: function (email, successCB) {
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/license/" + encodeURIComponent(email) + '/' + encodeURIComponent(app.license.email) + '/' + encodeURIComponent(app.password),
                dataType: "JSON",
                type: 'DELETE',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (results) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(results);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    products: function (successCB) {
        //get /products/MemlokProductList30072015

        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/products/MemlokProductList30072015",
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (products) {
                    mlLoading('hide');
                    if (products) {
                        if (successCB) {
                            successCB(products);
                        }
                    }
                }
            });

        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    sendMemlokUserVerse: function (userEmail, verseId, syncCB, errCB) {
        if (userEmail && app.online) {
            var verse = memlokDB.getVerseById(verseId);
            var userInfo = {
                userEmail: userEmail,
                verseId: verseId,
                _id: verse._id,
                imageId: verse.picture_id
            };
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/send/verse",
                data: userInfo,
                dataType: "JSON",
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }
                },
                success: function (returnJSON) {

                    mlLoading('hide');
                    if (returnJSON === null) {
                        if (errCB) {
                            errCB();
                        }
                    } else {
                        if (syncCB) {
                            syncCB(returnJSON);
                        }
                    }
                }
            });
        }
    },

    sendWelcomeEmail: function (userId, userName, licenseeEmail) {
        if (userId && app.online) {
            var userInfo = {
                email: licenseeEmail,
                userId: userId,
                name: userName,
            };
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/sendwelcomeemail",
                data: userInfo,
                dataType: "JSON",
                type: 'PUT',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');

                },
                success: function (returnJSON) {

                    mlLoading('hide');
                }
            });
        }
    },

    sendWelcomeGroupUser: function (email, userName) {
        if (app.online) {
            var userInfo = {
                email: email,
                name: userName
            };
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/sendwelcomegroupuser",
                data: userInfo,
                dataType: "JSON",
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');

                },
                success: function (returnJSON) {

                    mlLoading('hide');
                }
            });
        }
    },

    version: function (successCB, failCB) {
        //get /version

        mlLoading('show');
        $.ajax({
            timeout: app.timeout,
            url: this.serverPort + "/version",
            dataType: "JSON",
            type: 'GET',
            cache: false,
            error: function (xhr, ajaxOptions, thrownError) {
                mlLoading('hide');
                if (failCB) {
                    failCB(thrownError);
                }
            },
            success: function (version) {
                mlLoading('hide');
                if (version) {
                    if (successCB) {
                        successCB(version);
                    }
                }
            }
        });
    },

    helpLinks: function (successCB, failCB) {
        //get /version

        mlLoading('show');
        $.ajax({
            timeout: app.timeout,
            url: this.serverPort + "/helplinks",
            dataType: "JSON",
            type: 'GET',
            cache: false,
            error: function (xhr, ajaxOptions, thrownError) {
                mlLoading('hide');
                if (failCB) {
                    failCB();
                }
            },
            success: function (helpLinks) {
                mlLoading('hide');
                if (helpLinks) {
                    if (successCB) {
                        successCB(helpLinks);
                    }
                }
            }
        });

    },

    action: function (actions) {

        actions.time = moment().format("HH:mm:ss");
        actions.day = moment().format("YYYY-MM-DD");
        actions.userId = app.userPreferences.userId;
        if (app.os) {
            actions.os = app.os;
        }
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verseActions",
                dataType: "JSON",
                data: actions,
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                },
                success: function (version) {
                }
            });
        }

    },

    pushId: function (pushInfo) {

        pushInfo.userId = app.userPreferences.userId;
        if (app.os) {
            pushInfo.os = app.os;
        }
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/notificationid",
                dataType: "JSON",
                data: pushInfo,
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                },
                success: function (version) {
                }
            });
        }

    },

    verseAction: function (verse, action, page) {
        if (!page) {
            page = "";
        }
        if (!verse) {
            verse = memlokDB.getVerseById('425');
        }
        //get /version
        var actions = {
            "page": page,
            "action": action,
            "userId": app.userPreferences.userId,
            "version": mlConstants.bgversions[verse.bible_id],
            "reference": generateReference(verse),
            "verseId": verse.id,
            "time": moment().format("HH:mm:ss"),
            "day": moment().format("YYYY-MM-DD")
        };
        if (app.os) {
            actions.os = app.os;
        }
//		if (app.online === true) {
        if (false) { // set to not record verse actions
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/verseActions",
                dataType: "JSON",
                data: actions,
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                },
                success: function (version) {
                }
            });
        }

    },


    communityaccess: function (data) {
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/communityaccess",
                dataType: "JSON",
                data: data,
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                },
                success: function (results) {
                }
            });
        }

    },

    isFunctional: function (cb, failCb) {
        /*			$.ajax({
                        timeout: app.timeout,
                        url: this.serverPort + "/online",
                        dataType: "JSON",
                        data: {},
                        type: 'POST',
                        cache: false,
                        error: function (xhr, ajaxOptions, thrownError) {
                            app.online = false;
                            app.editOffline = true;
                            $('.jsElOnline').hide();
                            $('.jsElOffLineHeader').show();
                            if (failCb) {
                                failCb();
                            }
                        },
                        success: function (results) {
                            app.online = true;
                            app.editOffline = false;
                            if(cb) {
                                cb();
                                $('.jsElOnline').show();
                                $('.jsElOffLineHeader').hide();
                                if (app.appTesting === true) {
                                    $('.jsElTesting').hide();
                                }

                            }
                        }
                    });

         */
        axios.post(this.serverPort + "/isFunctional", {timeout: app.timeout})
            .then(function (response) {
                var isConnected = response.data;
                if (isConnected === true) {
                    if (cb) {
                        app.online = true;
                        app.functional = true;
                        app.editOffline = false;
                        cb();
                        $('.jsElOnline').show();
                        $('.jsElOffLineHeader').hide();

                    }
                } else {
                    app.online = false;
                    app.functional = false;
                    app.editOffline = true;
                    $('.jsElOnline').hide();
                    $('.jsElOffLineHeader').show();
                    if (failCb) {
                        failCb();
                    }

                }
            })
            .catch(function (error) {
                app.online = false;
                app.editOffline = true;
                $('.jsElOnline').hide();
                $('.jsElOffLineHeader').show();
                if (failCb) {
                    failCb();
                }

            })
            .then(function () {

            });


    },


    isOnline: function (cb, failCb) {
        /*			$.ajax({
                        timeout: app.timeout,
                        url: this.serverPort + "/online",
                        dataType: "JSON",
                        data: {},
                        type: 'POST',
                        cache: false,
                        error: function (xhr, ajaxOptions, thrownError) {
                            app.online = false;
                            app.editOffline = true;
                            $('.jsElOnline').hide();
                            $('.jsElOffLineHeader').show();
                            if (failCb) {
                                failCb();
                            }
                        },
                        success: function (results) {
                            app.online = true;
                            app.editOffline = false;
                            if(cb) {
                                cb();
                                $('.jsElOnline').show();
                                $('.jsElOffLineHeader').hide();
                                if (app.appTesting === true) {
                                    $('.jsElTesting').hide();
                                }

                            }
                        }
                    });

         */
        if (app.functional === true) {
            axios.post(this.serverPort + "/online", {timeout: app.timeout})
                .then(function (response) {
                    app.online = true;
                    app.editOffline = false;
                    if (cb) {
                        cb();
                        $('.jsElOnline').show();
                        $('.jsElOffLineHeader').hide();

                    }
                })
                .catch(function (error) {
                    app.online = false;
                    app.editOffline = true;
                    $('.jsElOnline').hide();
                    $('.jsElOffLineHeader').show();
                    if (failCb) {
                        failCb();
                    }

                })
                .then(function () {

                });
        }


    },

    isOnlineEx: function (cb, failCb) {
        /*			$.ajax({
                        timeout: app.timeout,
                        url: this.serverPort + "/online",
                        dataType: "JSON",
                        data: {},
                        type: 'POST',
                        cache: false,
                        error: function (xhr, ajaxOptions, thrownError) {
                            app.online = false;
                            app.editOffline = true;
                            $('.jsElOnline').hide();
                            $('.jsElOffLineHeader').show();
                            if (failCb) {
                                failCb();
                            }
                        },
                        success: function (results) {
                            app.online = true;
                            app.editOffline = false;
                            if(cb) {
                                cb();
                                $('.jsElOnline').show();
                                $('.jsElOffLineHeader').hide();
                                if (app.appTesting === true) {
                                    $('.jsElTesting').hide();
                                }

                            }
                        }
                    });

         */
        if (app.functional === true) {
            axios.post(this.serverPort + "/online", {timeout: app.timeout})
                .then(function (response) {
                    app.online = true;
                    app.editOffline = false;
                    if (cb) {
                        cb();
                        $('.jsElOnline').show();
                        $('.jsElOffLineHeader').hide();
                    }
                })
                .catch(function (error) {
                    app.online = false;
                    app.editOffline = true;
                    $('.jsElOnline').hide();
                    $('.jsElOffLineHeader').show();
                    if (failCb) {
                        //console.log('called failed callback for isOnlineEx');
                        app.startupFinishedExt = true;
                        app.finishInit();
                    }
                })
                .then(function () {
                });
        } else {
            app.online = false;
            app.editOffline = true;
            $('.jsElOnline').hide();
            $('.jsElOffLineHeader').show();
            if (failCb) {
                //console.log('called failed callback for isOnlineEx');
                app.startupFinishedExt = true;
                app.finishInit();
            }

        }


    },


    userHasLicense: function (successCB, noLicenseCB, noMoreCB) {
        // get /license/:email/:os

        if (!noLicenseCB) {
            noLicenseCB = function () {
                memLokErrAlert('The user license does not exist. Please check the spelling.')
            };
        }
        var userEmail = null;
        /*		if (app.license && app.license.email === app.userId) {
                    if (successCB) {
                        successCB(_.cloneDeep(app.license));
                    }
                }*/
        if (!userEmail) {
            userEmail = app.userId || app.userPreferences.userId;
        }
        if (app.online === true && userEmail && userEmail !== null) {
            mlLoading('show');
            $.ajax({
                    timeout: app.timeout,
                    url: memlokServer.serverPort + "/license/" + userEmail + '/' + app.os,
                    dataType: "JSON",
                    type: 'GET',
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        mlLoading('hide');
                        noLicenseCB();
                    },
                    success: function (license) {
                        mlLoading('hide');
                        if (license) {
                            app.license = _.cloneDeep(license);
                            if (app.license.sku === 'evaluation') {
                                app.license.expired = isExpired(license);
                                license.expired = app.license.expired;
                            }
                            removeLocalUserLicense();
                            storeAndUpdateLicense(license);
                            if (license.noMoreLicenses === false) {
                                if (successCB) {
                                    successCB(license);
                                }

                            } else {
                                if (noMoreCB) {
                                    noMoreCB(license);
                                }
                            }
                            setLicenseTitle();
                        } else {
                            app.license = null;
                            app.noLicense = true;
                            app.userPreferences.version = '1';
                            if (noLicenseCB) {
                                app.userPreferences.license = null;
                                noLicenseCB(license);
                            }
                            app.free = true;
                            removeLocalUserLicense();
                            setFullApp(false);
                            setLicenseTitle();
                        }
                    }
                }
            );
        } else {

            setLicenseTitle();

        }
    },

    getStudentInfo: function (studentEmail, successCB) {
        // get /license/:email/:os

        if (app.online && studentEmail && studentEmail !== null) {
            mlLoading('show');
            $.ajax({
                    timeout: app.timeout,
                    url: this.serverPort + "/student/userid/" + studentEmail + '/password/student7info7',
                    dataType: "JSON",
                    type: 'GET',
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        mlLoading('hide');
                    },
                    success: function (studentInfo) {
                        mlLoading('hide');
                        if (studentInfo) {
                            if (successCB) {
                                successCB(studentInfo, true);
                            }
                        } else {
                            studentInfo = {userId: studentEmail};
                            if (successCB) {
                                successCB(studentInfo, false);
                            }
                        }
                    }
                }
            );
        }
    },

    licenseExpired: function (successCB, noLicenseCB) {
        // get /license/:email/:os
        var deviceLicense = app.license;
        var userEmail = app.userId;
        if (deviceLicense) {
            userEmail = deviceLicense.email; // get the user who registered the device
        }
        if (userEmail && app.online === true) {
            if (app.online === true) {
                let url = this.serverPort + "/license/" + userEmail + '/' + app.os;
                mlLoading('show');
                $.ajax({
                    timeout: app.timeout,
                    url: url,
                    type: 'GET',
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        mlLoading('hide');
                    },
                    success: function (license) {
                        mlLoading('hide');
                        app.message = "";
                        if (license && license.email === app.userId) {
                            if (license.message) {
                                app.message = license.message;
                            }
//							app.license = license;
                            //					app.userPreferences.license = license;
                            if (successCB) {
                                successCB(license);
                            }
                        } else {

                            //app.userPreferences.license = app.license = license = null;
                            storeAndUpdateLicense(license);
                            if (noLicenseCB) {
                                noLicenseCB();
                            }
                        }
                    }
                });
            } else {
                if (app.online === false) {
                    offLineDialog();
                }
            }
        }
    },

    createLicense: function (sku, successCB) {
        // /purchase/:email/:sku/:name
        if (app.online === true) {
            var email;
            email = app.userId;

            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/purchase/" + email + '/' + sku + '/' + 'none',
                dataType: "JSON",
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (license) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(license);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },


    syncFromServer: function (userid, password, syncCB, errorCB, doTimer) {
        memlokServer.isOnline(function () {
            if (userid && app.online === true) {
                mlLoading('show');
                $.ajax({
                    timeout: app.timeout,
                    url: memlokServer.serverPort + "/userid/" + encodeURIComponent(userid) + "/password/" + encodeURIComponent(password) + "/review",
                    dataType: "JSON",
                    type: 'GET',
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        var startup = false;
                        mlLoading('hide');
                        if (app.mlDb.verse !== null || (thrownError === "")) {
                            if (xhr.status === 403) {
                                memLokErrAlert(property.loginFailed);
                            } else {
                                slowNetworkCommunication(true);
                            }
                        } else if (errorCB) {
                            errorCB(xhr);
                        } else {
                            memLokErrAlert(property.loginFailed);

                        }
                    }, success: function (obj) {
                        app.oldPrefs = _.cloneDeep(app.userPreferences);
                        if (obj) {
                            mlConsoleLog('sync from server return = ' + JSON.stringify(obj));
                            //todo: why was the following code introduced in international
//						resetProfile(true);
                            if (!obj.prefs.verseBucket) {
                                setupVerseBucket(obj.prefs);

                            }
                            syncCB(obj);
                        } else {
                            memLokErrAlert(property.loginFailedNoUser);
                        }
                        mlLoading('hide');
                    }
                });
            } else {
                if (!app.online) {
                    offLineDialog();
                }
//			startupPage();
            }
        });
    },

    loginExt: function (userid, password, syncCB, errorCB) {
        if (userid) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/login/userid/" + encodeURIComponent(userid) + "/password/" + encodeURIComponent(password) + "/review",
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    var startup = false;
                    mlLoading('hide');
//					offLineDialog();
                    if (thrownError === "") {

                        slowNetworkCommunication(true);
                    } else if (thrownError === "Forbidden") {

                        memlokAlert('Please check to make sure your login or password are correct.');
                    } else {
                        if (errorCB) {
                            loginErrorHandling(xhr);
                        }
                    }


                }, success: function (returnJSON) {
                    if (!returnJSON.error) {
                        mlConsoleLog('sync from server return = ' + JSON.stringify(returnJSON));
//						resetProfile(true);
                        if (syncCB) {
                            syncCB(returnJSON);
                        }
                    } else {
                        if (returnJSON.error === 'Invalid password') {
                            memlokAlert('Please check to make sure your login or password are correct.');
                        }

                        if (returnJSON.error === 'No user') {
                            activateAccount(userid, password);
                        }

                    }
                    mlLoading('hide');
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
            startupPage();
        }
    },

    login: function (userid, password, syncCB, errorCB) {
        if (userid) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/" + encodeURIComponent(userid) + "/password/" + encodeURIComponent(password) + "/review",
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    var startup = false;
                    mlLoading('hide');
//					offLineDialog();
                    if (thrownError === "") {

                        slowNetworkCommunication(true);
                    } else if (thrownError === "Forbidden") {

                        memlokAlert('Please check to make sure your login or password are correct.');
                    } else {
                        if (errorCB) {
                            loginErrorHandling(xhr);
                        }
                    }


                }, success: function (returnJSON) {
                    if (returnJSON) {
                        mlConsoleLog('sync from server return = ' + JSON.stringify(returnJSON));
//						resetProfile(true);
                        if (syncCB) {
                            syncCB(returnJSON);
                        }
                    } else {
                        memlokAlert(property.loginFailed);
                    }
                    mlLoading('hide');
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
            startupPage();
        }
    },

    syncReviewPageCB: function (returnObj) {
        memlokServer.syncCB(returnObj);
        setupReviewFlow(setupVerseListForReview());
    },

    callAppBrowserCB: function (returnObj) {
        memlokServer.syncCB(returnObj);
    },

    syncTopicsCB: function (returnObj) {
        memlokServer.syncCB(returnObj);
        memlokServer.needToMakePurchase();
    },

    needtoMakePurchase: function (returnObj) {
        memlokServer.syncCB(returnObj);
        setupTopicPage();
    },

    syncCB: function (returnObj) {
        setUserInfo(returnObj);
    },

    syncLoginCB: function (returnObj) {
        setupUserProfile(returnObj);
//		mlShowPage('main');
    },


    restorePurchases: function () {
        const {store, ProductType, Platform} = CdvPurchase;
        store.update();
        store.when()
            .approved(transaction => transaction.verify())
            .receiptUpdated(receipt => {
                if (store.owned(app.iosProduct) ) {
                    if (app.userPreferences.userId && app.userPreferences.userId !== '')
                    {
                        memlokAlert('purchases restored.');
                        finishPurchase(product, app.storePlatform);
                    } else {
                        memlokAlert('Please login to restore purchases.');
                    }
                } else {
                    memlokAlert('No purchases to restore.' + app.iosProduct);
                }
            });
    },

    syncSwitchUserLoginCB: function (returnObj) {
        setupUserProfile(returnObj);
        app.currentReviewDate = ''
        app.showSeldom = false;
        if (rotationIsOff()) {
            setReviewCardPos(0); // the saved position belongs to the previous login
        }
        setupReviewFlow(setupVerseListForReview());
        firstVerse();
        //	mlShowPage('main');
        mlShowPage('welcome-user');
    },


    createUser: function (pref, successCB, errorCB) {
        var profile = {
            username: pref.userId,
            password: pref.password,
            firstName: pref.firstName,
            lastName: pref.lastName,
            email: pref.email,
            prefs: pref
        };
        if (app.online === true) {
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/",
                dataType: "JSON",
                type: 'POST',
                data: profile,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    if (xhr.statusText.indexOf("error") >= 0) {
                        if (errorCB) {
                            errorCB(xhr);
                        } else {
                            slowNetworkCommunication();
                        }
                    } else {
                        memlokAlert("User Id already exists", 'createUser');
                    }
                },
                success: function (returnObject) {
                    app.createdUser = pref.userId;
                    mlConsoleLog('user created = ' + JSON.stringify(returnObject));
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },


    assignCard: function (verseId, people, successCB, errorCB) {
        let verse = getVerseById(verseId)
        let data = {
            "verse": verse,
            "people": people,
            "userId": app.userPreferences.userId
        }
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/assigncard/",
                dataType: "JSON",
                data: data,
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    var errorText = '';
                    if (xhr.statusText.indexOf("timeout") >= 0) {
                        slowNetworkCommunication();
                    } else {
                        errorText = "call to server failed";
                        if (errorCB) {
                            errorCB(errorText);
                        }
                    }
                },
                success: function (returnObject) {

                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    getAssignCard: function (userId, verseId, successCB, errorCB) {
        let verse = getVerseById(verseId)
          if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/assigncard/" + userId + "/" + verseId,
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    var errorText = '';
                    if (xhr.statusText.indexOf("timeout") >= 0) {
                        slowNetworkCommunication();
                    } else {
                        errorText = "call to server failed";
                        if (errorCB) {
                            errorCB(errorText);
                        }
                    }
                },
                success: function (returnObject) {

                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },
    updateUser: function (userId, password, newpassword, email, successCB, errorCB) {
        var errorText;
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/" + encodeURIComponent(userId) + '/password/' + encodeURIComponent(password) + '/newpassword/' + encodeURIComponent(newpassword) + '/email/' + email,
                dataType: "JSON",
                type: 'PUT',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    var errorText = '';
                    if (xhr.statusText.indexOf("timeout") >= 0) {
                        slowNetworkCommunication();
                    } else {
                        errorText = property.passwordNotCorrect;
                        if (errorCB) {
                            errorCB(errorText);
                        }
                    }
                },
                success: function (returnObject) {

                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (app.online === false) {
                offLineDialog();
            }
        }
    },

    syncToServer: function (pref, successCB) {
        var reviewList = _.cloneDeep(pref.reviewVerses),
            reviewDates = _.cloneDeep(pref.allReviewDays),
            profile = {
                username: pref.userId,
                password: pref.password,
                email: pref.email,
                prefs: pref
            };
        profile.prefs.reviewVerses = reviewList; // not use after migrations done with v8
        mlConsoleLog(' sync to server reviewList =  ' + reviewList);
//        profile.prefs.syncToken = moment().format();
        var userPassword = encodeURIComponent(profile.password);


        if (profile.username && app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/" + encodeURIComponent(profile.username) + "/password/" + encodeURIComponent(profile.password) + "/review/" + [],
                dataType: "JSON",
                type: 'PUT',
                data: profile,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (xhr.statusText.indexOf("error") >= 0) {
                        slowNetworkCommunication();
                    } else {
                        memlokAlert(property.serverError);
                    }
//					$("#userIsCreated").addClass("clear");
//					$("#userExists").removeClass("clear");
                }, success: function (rObj) {

                    mlLoading('hide');
                    mlConsoleLog("Exiting setReviewList.success()");

                    if (successCB) {
                        successCB(rObj);
                    }
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

        //	prefToArray();
    },

    syncToServerExt: function (pref, successCB) {
        var reviewList = _.cloneDeep(pref.reviewVerses),
            reviewDates = _.cloneDeep(pref.allReviewDays),
            profile = {
                username: pref.userId,
                password: pref.password,
                email: pref.email,
                prefs: pref
            };
        profile.prefs.reviewVerses = reviewList; // not use after migrations done with v8
//        profile.prefs.syncToken = moment().format();
        mlConsoleLog(' sync to server reviewList =  ' + reviewList);
        var userPassword = encodeURIComponent(profile.password);


        if (profile.username && app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/" + encodeURIComponent(profile.username) + "/password/" + encodeURIComponent(profile.password) + "/synctoserver/" + [],
                dataType: "JSON",
                type: 'PUT',
                data: profile,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (xhr.statusText.indexOf("error") >= 0) {
                        slowNetworkCommunication();
                    } else {
                        memlokAlert(property.serverError);
                    }
//					$("#userIsCreated").addClass("clear");
//					$("#userExists").removeClass("clear");
                }, success: function (rObj) {

                    mlLoading('hide');
                    mlConsoleLog("Exiting setReviewList.success()");

                    if (successCB) {
                        successCB(rObj);
                    }
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

        //	prefToArray();
    },

    recoverPassword: function (userid, syncCB, errCB) {
        if (userid && app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/" + encodeURIComponent(userid),
                dataType: "JSON",
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }
                },
                success: function (returnJSON) {

                    mlLoading('hide');
                    if (syncCB) {
                        syncCB(returnJSON);
                    }
                }
            });
        }
    },

    sendExpirationEmail: function (days) {
        app.userPreferences.expirationEmail = app.userPreferences.expirationEmail || false;
        app.expirationEmail = app.expirationEmail || app.userPreferences.expirationEmail;
        if (app.expirationEmail === false && app.userPreferences.userId) {
            app.userPreferences.email = app.userPreferences.email || app.userPreferences.userId;
            app.userPreferences.name = app.userPreferences.name || '';
            app.userPreferences.expirationEmail = true;
            app.expirationEmail = true;
            memlokServer.syncToServer(app.userPreferences);
            if (userid && app.online === true) {
                mlLoading('show');
                let data = {
                    "userId": app.userPreferences.userId,
                    "email": app.userPreferences.email,
                    "name": app.userPreferences.name,
                    "daysLeft": days
                }
                $.ajax({
                    timeout: app.timeout,
                    url: this.serverPort + "/expirationemail/",
                    dataType: "JSON",
                    type: 'PUT',
                    data: data,
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        mlLoading('hide');
                        if (errCB) {
                            errCB(xhr);
                        }
                    },
                    success: function (returnJSON) {

                        mlLoading('hide');
                    }
                });
            }
        }
    },

    validateUser: function (userid, successCB, failCB) {
        if (app.online === true && userid) {
            app.userValid = false;
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/userid/" + encodeURIComponent(userid) + '/exists',
                dataType: "JSON",
                type: 'GET',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (returnJSON) {
                    mlLoading('hide');
                    if (returnJSON.error) {
                        if (failCB) {
                            failCB();
                        }
                        return;
                    }
                    if (successCB) {
                        app.userValid = true;
                        successCB(userid);
                    }
                }
            });
        } else {
            app.userValid = false;
        }
    },

    purchase: function (email, sku, name, product) {
        var userId = email || app.userPreferences.userId || app.userId;
        var userName = name || app.userPreferences.name || '';
        if (userId) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + "/purchase/" + userId + '/' + sku + '/' + userName,
                dataType: "JSON",
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                },
                success: function (returnJSON) {
                    mlLoading('hide');
                    if (returnJSON.error) {
                        if (errCB) {
                            errCB(userid);
                        }
                        return;
                    }
                    app.license = _.cloneDeep(returnJSON);
                    console.log('Purchase is now complete');
                    /*                   BootstrapDialog.show({
                                               title: "PURCHASED APPROVED",
                                               message: "You may now use the Forever Edition.",
                                               draggable: true,
                                               closable: false,
                                               buttons: [{
                                                   label: 'Continue',
                                                   action: function (dialogItself) {
                                                       dialogItself.close();
                                                   }
                                               }]
                                           });
                   */


                }
            });
        } else {
            console.log('No Purchase Made')
        }
    },

    writeImage: function (dataURL, share, successCB, errCB) {
        var newImage = {
            share: share,
            image: dataURL,
            userId: app.userPreferences.userId
        };
        if (app.userPreferences.userId && app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/image', dataType: "JSON", type: "post", data: newImage, cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }
                }, success: function (returnObject) {

                    mlLoading('hide');
                    var imageId = returnObject.lastID;
                    app.images.push(imageId);
                    app.imageList = _.clone(app.images);
                    app.numStoredImages = app.images.length;
                    app.imageMax = app.images.length - 1;
                    app.userImages[imageId] = dataURL;

                    $('#userImages').collapse('show');
                    successCB(imageId);

                }
            });
        }
    },

    getImage: function (imageId, successCB, errCB) {
        if (app.userPreferences.userId && app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/image/' + imageId,
                dataType: "JSON",
                type: 'get',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }
                }, success: function (image) {
                    mlLoading('hide');

                    app.images.push(image);
                    app.imageMax = app.images.length - 1;
                    app.numStoredImages = app.images.length;
                    app.userImages[imageId] = image;
                    if (successCB) {
                        successCB(image);
                    }
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    getShareCard: function (verse, startColor, cb) {
        if (app.userPreferences.userId && app.online === true) {
            mlLoading('show');

            var newPictureId = getNewPictureId(verse.picture_id, verse.id);
            var data = {};
            data.verseText = verse.scripture;
            data.reference = generateReference(verse);
            data.mansays = verse.man_says;
            data.topic = verse.topic;
            data.threeDimage = true;
            let secondImageVerse = _.find(verseImages, {'id': verse.id})
            if (secondImageVerse) {
                data.imagepath = secondImageVerse.secondImage + '.webp';
            } else {
                data.imagepath = newPictureId + '.webp';
            }
            data.startColor = startColor;
            data.id = verse.id;
            var url = this.serverPort + '/composeshare';
            $.ajax({
                timeout: app.timeout,
                url: url,
                dataType: "JSON",
                type: 'put',
                data: data,
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    //console.log(xhr);
                }, success: function (base64Image) {
                    mlLoading('hide');

                    cb(base64Image);
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    exists: function (userId, successCB, failCB, offlineCB) {
        if (userId && app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/userid/' + encodeURIComponent(userId) + '/exists',
                dataType: "JSON",
                type: 'get',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
//					loginErrorHandling(xhr);
                    app.editOffline = true;
                    mlLoading('hide');

                    mlConsoleLog('memlokSever exists is offline 1');
                    if (offlineCB) {
                        offlineCB();
                    }
                }, success: function (returnJSON) {
                    app.editOffline = false;
                    mlLoading('hide');

                    if (returnJSON.hasOwnProperty('error')) {
                        if (failCB) {
                            failCB();
                        }
                    } else if (successCB) {
                        successCB();
                    }
                }
            });
        }

    },

    deleteImage: function (imageId, successCB, errCB) {
        if (app.userPreferences.userId && app.online === true) {
            //console.log('Get offline = ' + app.online);
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/image/user/' + imageId,
                dataType: "JSON",
                type: 'delete',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB();
                    }
                }
            });

        } else {
            //console.log('get images offline');
            app.startupFinishedExt = true;
            if (successCB) {
                successCB();
            }
            if (!app.online) {
                offLineDialog();
            }
        }

    },


    removeAssigned: function (id, successCB, errCB) {
        if (app.userPreferences.userId && app.online === true) {
            //console.log('Get offline = ' + app.online);
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/user/'+ app.userPreferences.userId + '/verse/' + id + '/' + moment().format() ,
                dataType: "JSON",
                type: 'delete',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB();
                    }
                }
            });

        } else {
            //console.log('get images offline');
            app.startupFinishedExt = true;
            if (successCB) {
                successCB();
            }
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    getImages: function (successCB, errCB) {
        //console.log('get images');
        if (app.userPreferences.userId && app.online === true) {
            //console.log('Get offline = ' + app.online);
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/images/user/' + app.userPreferences.userId,
                dataType: "JSON",
                type: 'get',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    addUserImages(returnObject);
                    storeUserImages(returnObject);
                    app.startupFinishedExt = true;
                    if (successCB) {
                        successCB();
                    }
                }
            });

        } else {
            //console.log('get images offline');
            app.startupFinishedExt = true;
            if (successCB) {
                successCB();
            }
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    getMessages: function (userId, type, dismissed, successCB, errCB) {
        if (userId) {
            var data = {
                userId: userId,
                messageType: type,
                dismissed: dismissed
            };

            if (app.online === true) {
                mlLoading('show');
                $.ajax({
                    timeout: app.timeout,
                    url: this.serverPort + '/messages',
                    dataType: "JSON",
                    data: data,
                    type: 'POST',
                    cache: false,
                    error: function (xhr, ajaxOptions, thrownError) {
                        mlLoading('hide');
                        if (errCB) {
                            errCB(xhr);
                        }

                        slowNetworkCommunication();
                        app.online = false;
                    },
                    success: function (returnObject) {
                        mlLoading('hide');
                        if (successCB) {
                            successCB(returnObject);
                        }
                    }
                });
            } else {
                if (!app.online) {
                    offLineDialog();
                }
            }
        }

    },


    putMessage: function (userId, type, dismissed, content,
                          successCB, errCB) {

        var data = {
            userId: userId,
            messageType: type,
            dismissed: dismissed,
            content: content,
            timestamp: moment().toISOString()
        };

        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/message',
                dataType: "JSON",
                data: data,
                type: 'PUT',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    getGameInfo: function (gameInfo, successCB) {

        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/gameInfo',
                dataType: "JSON",
                data: gameInfo,
                type: 'POST',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    putGameInfo: function (gameInfo, successCB) {
        if (app.os) {
            gameInfo.os = app.os;
        }
        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/gameInfo',
                dataType: "JSON",
                data: gameInfo,
                type: 'PUT',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    if (successCB) {
                        successCB();
                    }
                    mlLoading('hide');
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

    },

    subscribeNewsletter: function (userId) {

        if (app.online === true) {

            var data = {
                email: userId
            };

            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/subscribeNewsletter',
                dataType: "JSON",
                data: data,
                type: 'PUT',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                },
                success: function (returnObject) {
                }
            });
        }

    },
    composePage: function (verseList) {

        if (app.online === true) {
            var data = {
                cardList: verseList
            };
            axios.put(this.imageServerPort + "/composepage", data, {responseType: 'blob', timeout: app.timeout})
                .then(function (response) {
                        if (app.os === 'ios') {
                            filePath = cordova.file.cacheDirectory;
                        }
                        if (app.os === 'android') {
                            filePath = cordova.file.applicationStorageDirectory;

                        }
                        if (filePath.slice(-1) === '/') {
                            filePath = filePath.slice(0, -1);
                        }
                        dataBlob = new Blob([response.data], {type: 'application/pdf'});
                        window.resolveLocalFileSystemURL(
                            filePath,
                            function onResolveSuccess(dirEntry) {
                                dirEntry.getFile(
                                    fileName,
                                    {create: true},
                                    function onGetFileSuccess(file) {
                                        writeFile(file, dataBlob);
                                        // At this point, the file has been downloaded successfully
                                        //                                   window.open(file.toURL(), "_system"); // This line does nothing, and I don't understand why.
                                        //                                      cordova.plugins.printer.print(filePath+'/'+fileName);)

                                    }
                                );
                            },
                            function (error) {
                                console.log(error);
                            }
                        );
//                    cordova.plugins.printer.print(returnObject);
                    }
                )
                .catch(function (error) {
                    console.log(error);
                })
                .then(function () {
                });
            /*      $.ajax({
                      timeout: app.timeout,
                      url: this.serverPort + '/composepage',
                      data: data,
                      type: 'PUT',
                      cache: false,
                      dataType: 'application/pdf',
                      error: function (xhr, ajaxOptions, thrownError) {
                          alert('error in recieve');
                      },
                      success: function (returnObject) {
                          var filePath = cordova.file.tempDirectory;  // Note: documentsDirectory is set to "" by Cordova, so I cannot use that
                          dataBlob = new Blob ([returnObject], {type: 'application/pdf'});
                          window.resolveLocalFileSystemURL(
                              filePath,
                              function onResolveSuccess(dirEntry) {
                                  dirEntry.getFile(
                                      fileName,
                                      {create: true},
                                      function onGetFileSuccess(file) {
                                          writeFile(file, dataBlob);
                                          // At this point, the file has been downloaded successfully
       //                                   window.open(file.toURL(), "_system"); // This line does nothing, and I don't understand why.
                                          cordova.plugins.fileOpener2.open(
                                              filepath + filename,
                                              mime,
                                              {
                                                  error : function(){ },
                                                  success : function(){ }
                                              }
                                          );
                                      }
                                  );
                              }
                          );
      //                    cordova.plugins.printer.print(returnObject);
                      }
                  });*/
        }

    },


    unsubscribeNewsletter: function (userId) {

        if (app.online === true) {

            var data = {
                email: userId
            };

            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/subscribeNewsletter',
                dataType: "JSON",
                data: data,
                type: 'DELETE',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                },
                success: function (returnObject) {
                }
            });
        }

    },


    deleteMessages: function (userId, type, dismissed,
                              successCB, errCB) {

        var data = {
            userId: userId,
            messageType: type,
            dismissed: dismissed
        };

        if (app.online === true) {
            mlLoading('show');
            $.ajax({
                timeout: app.timeout,
                url: this.serverPort + '/message',
                dataType: "JSON",
                data: data,
                type: 'DELETE',
                cache: false,
                error: function (xhr, ajaxOptions, thrownError) {
                    mlLoading('hide');
                    if (errCB) {
                        errCB(xhr);
                    }


                    slowNetworkCommunication();
                },
                success: function (returnObject) {
                    mlLoading('hide');
                    if (successCB) {
                        successCB(returnObject);
                    }
                }
            });
        } else {
            if (!app.online) {
                offLineDialog();
            }
        }

    }


};


function onLocalFilesystemErrorCB(err) {
    alert("File system error = " + err);
}


function setUserInfo(returnObj) {
    // userID and password is in the returned object
    var prefs;
    if (typeof returnObj.prefs === 'string') {
        prefs = JSON.parse(returnObj.prefs);
    } else {
        prefs = returnObj.prefs;
    }
    setUserProfile(prefs);
    writeUserProfile();
}

function loginErrorHandling(xhr) {
    mlConsoleLog('xhr error = ' + xhr.statusText);
    if (xhr.statusText.indexOf("error") >= 0) {
        memLokErrAlert(property.loginFailedServer);


    } else {
        $('#login-error').html('The password is wrong or the account does not exist');
    }
    app.userId = app.userPreferences.userId;
    app.password = app.userPreferences.password;
}

function useFeature(feature) {
    return _.find(app.features, {name: feature});
}

memlokserverInitDb = {};


function loginErrorCB() {
    $('#password').val("");
    $('#userid').val("");
    mlShowPage('profileLogin');
}