var startOfUserImages = mlConstants.userImagesStartingIndex;

function searchImage() {
    app.reset = false;
    var searchText = _.trim($('#searchText').val());
    if (searchText.length === 0) {
        return;
    }
    searchForImage(searchText);
    app.imageStart = 0;
    app.imageMax = app.images.length - 1;
    if (searchText.length > 0 && app.reset === false) {
        displayForward();
    } else {
        displayImagesStart();
    }
    $('#image-save-btn').attr('disabled', 'disabled');
}

function searchImageHaveWord() {
    app.reset = false;
    var searchText = _.trim($('#verseSearchText').val());
    if (searchText.length === 0) {
        return;
    }
    searchForImageHave(searchText);
    app.imageStart = 0;
    app.imageMax = app.images.length - 1;
    if (searchText.length > 0 && app.reset === false) {
        displayForward();
    } else {
        displayImagesStart();
    }
    $('#image-save-btn').attr('disabled', 'disabled');
}

function searchImageFirstWord() {
    app.reset = false;
    var searchText = _.trim($('#verseSearchText').val());
    if (searchText.length === 0) {
        return;
    }

    searchForImageFirstWord(searchText);
    app.imageStart = 0;
    app.imageMax = app.images.length - 1;
    if (searchText.length > 0 && app.reset === false) {
        displayForward();
    } else {
        displayImagesStart();
    }
    $('#image-save-btn').attr('disabled', 'disabled');
}


function setVersesStart() {
    app.imageSearch = 0;
    chooseSegment('#versesStartWith');
    $('#verseSearchText').attr('placeholder', 'Verse starts with...');
}

function setVersesContain() {
    app.imageSearch = 1;
    chooseSegment('#versesContain');
    $('#verseSearchText').attr('placeholder', 'Verse contains...');
}

function getMemLokImages() {
    if (app.imageSearch === 1) {
        searchImageHaveWord();
    } else {
        searchImageFirstWord();
    }
    showMemLokImagesTop();
}

// Scrolls the page so the element sits just below the fixed header of the add image page
function scrollBelowHeader(selector) {
    var header = $('#addNewVerseImageHeader .ml-nav-header-b6')[0];
    var headerBottom = header ? Math.max(header.getBoundingClientRect().bottom, 0) : 0;
    var top = $(selector)[0].getBoundingClientRect().top + window.pageYOffset - headerBottom - 8;
    $('html, body').stop().animate({scrollTop: top}, 300);
}

// After a search, brings the first images into view
function showMemLokImagesTop() {
    if ($('#memLokImages').children().length === 0) {
        return;
    }
    $('#verseSearchText').blur();
    // Wait for the phone's keyboard to close, or it moves the page again
    setTimeout(function () {
        var list = $('#memlok-images')[0];
        list.scrollTop += $('#memLokImages')[0].getBoundingClientRect().top - list.getBoundingClientRect().top;
        scrollBelowHeader('#memlok-images');
    }, 300);
}

function createImageData(start, end, images, suppliedImages) {
    var i;
    var ii = start;
    suppliedImages = suppliedImages || app.images;
    if (ii < 0) {
        ii = 0;
    }
    i = end;

    while (i > ii) {
        i--;
        var imageSrc = {};
        imageSrc.id = suppliedImages[i].toString(10);
        imageSrc.width = app.selectImageWidth.toString();
        imageSrc.height = app.selectImageHeight.toString();
        images.push(imageSrc);
    }
}

function renderImages(start, end, location, template) {

    template = template ||  "#image-template";
    var source = $(template).html();
    var template = Handlebars.compile(source);

    var data = {
        images: []
    };

    if (!location) {
        location = '#myImages';
        data.title = 'Original Image';

    } else {
        data.title = 'Select image from search';
    }


    createImageData(start, end, data.images);

    Handlebars.registerHelper('imageDisplaySrc', function () {
        if (parseInt(this.id) > 0) {
            return imageSource(this.id);
        }
        return null;
    });

    Handlebars.registerHelper('id', function () {
        return this.id;
    });

    Handlebars.registerHelper('imageHeight', function () {
        return app.imageHeight;
    });


    Handlebars.registerHelper('imageWidth', function () {
        return app.imageWidth;
    });


    if (data.images.length === 0) {
        $(location).empty().html('<h1 class="userFontSize">' +
            HTMLProperties.HTMLNoImagesReturned + '</h1>');
    } else {
        $(location).empty().html(template(data));
    }

    localizeHTML(selectImageProp);
    chooseImage(app.selectedImage);
    updateAppCSS();
}

function resetImagePage() {
    $('#image-save-btn').attr('disabled', 'disabled');
    $('#searchText').val('');
    $('#myImages').empty();

}

function chooseImage(id) {
    if (id >= 0) {
        $('.verseImage' + app.selectedImage).removeClass('imageSelect');

        app.selectedImage = id;
        mlConsoleLog('selectedImage = ' + app.selectedImage);
        $('#image-save-btn').removeAttr('disabled');
    } else {
        $('#image-save-btn').attr('disabled', 'disabled');
    }
}

function isImageUsed(id) {
    var used = _.find(userVerses, { picture_id: id });
    if (!used) {
        used = _.find(userVerses, { secondImage: id });
    }
    if (!used) {
        _.find(userVerses, { picture_id: id.toString() });
    }
    if (!used) {
        _.find(userVerses, { secondImage: id.toString() });
    }
    return used;
}
function deleteImage(id) {
    if (isImageUsed(id)) {
        BootstrapDialog.show({
            title: 'IMAGE IS USED',
            message: 'You cannot delete the image because it is used!',
            buttons: [{
                label: 'OK',
                action: function (dialogItself) {
                    dialogItself.close();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            }],
            closable: false, // <-- Default value is false
            draggable: true // <-- Default value is false


        });
    } else {
   memlokServer.deleteImage(id, function (result) {
           viewUserImages(true);
       },
       function (error) {}
   )
        }

}
function deleteUserImage(id) {
    let imageSrc = imageSource(id, id, false);
    let imageString = '<img src="' + imageSrc + '"' + 'width="300" height="200"/>' ;
    BootstrapDialog.show({
        title: 'DELETE USER IMAGE',
        message: 'Are you sure you want to delete this image?. ' + imageString,
        buttons: [{
            label: 'DELETE',
            action: function (dialogItself) {
                deleteImage(id);
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
        },
            {
                label: 'CANCEL',
                action: function (dialogItself) {
                    dialogItself.close();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false


    });

}
function chooseOrDeleteImage(id) {

    BootstrapDialog.show({
        title: 'CHOOSE OR DELETE IMAGE',
        message: 'Choose this image for your card or delete it from your account.',
        buttons: [{
            label: 'CHOOSE',
            action: function (dialogItself) {
                userChooseImage(id);
                dialogItself.close();
            },
            cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            },
            {
                label: 'DELETE',
                action: function (dialogItself) {
                    deleteUserImage(id);
                    dialogItself.close();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            },
            {
                label: 'CANCEL',
                action: function (dialogItself) {
                    app.importImage = false;
                    dialogItself.close();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            }],
        closable: false, // <-- Default value is false
        draggable: true // <-- Default value is false


    });


}

function userChooseImage(id) {

    if (id >= 0) {
        app.selectedImage = id;
        if (app.secondVerseImage === true) {
            app.editVerse.secondImage = parseInt(id);
        } else {
            app.editVerse.picture_id = parseInt(id);
        }
        showEditImages();
        $('.collapse').collapse('hide');
    } else {
        $('#image-save-btn').attr('disabled', 'disabled');
    }
}

function clearSelectedImage() {
    $('.verseImage' + app.selectedImage).removeClass('imageSelect');
}

function imageDisplayReset() {
    app.imageInc = app.numberOfImages;
    app.imageMax = app.images.length - 1;
    app.imageStart = 0;
    app.reset = true;
    app.imageEnd = app.imageInc;
    if (app.imageMax < app.imageInc) {
        app.imageInc = app.imageMax;
    }
}

function getAllImages() {
    app.images = _.clone(app.imageList);
}

function showCurrentImage() {
    if (app.editVerse.picture_id && app.verseEdit === true) {
        //	app.images.unshift(app.editVerse.picture_id);
        app.selectedImage = parseInt(app.editVerse.picture_id);

    }
}

function getUserImages() {
    app.images = _.filter(app.imageList, function (image) {
        return parseInt(image) > startOfUserImages;
    });
    if (!app.images) {
        app.images = [];
    }
    if (app.editVerse && app.editVerse.picture_id && app.verseEdit === true) {
//		app.images.unshift(app.editVerse.picture_id);
        app.selectedImage = parseInt(app.editVerse.picture_id);
    }
    renderImages(0, app.images.length, '#userImages', '#image-template-user');
    mlLoading('hide');
    app.loadUserImages = false;


}

function viewUserImages(loadImages) {
    if (loadImages === undefined) {
        loadImages = false;
    }
//	app.loadUserImages = !app.loadUserImages;
    if (app.loadUserImages === true || loadImages === true) {
        mlLoading('show');
        app.loadUserImages = true;
        memlokServer.getImages(getUserImages);
    }
}

function searchForImage(searchString) {
    if (_.trim(searchString).length === 0) {
        getAllImages();
        imageDisplayReset();
    } else {
        app.images = _.sortBy(_.uniq(_.map(_.filter(allVerses, function (verse) {
            if (verse.scripture) {
                var textArray = mlWords(verse.scripture.toLowerCase()),
                    searchArray = mlWords(searchString.toLowerCase());

                return (_.intersection(textArray, searchArray).length == searchArray.length);
            } else {
                return false;
            }
        }), 'picture_id')));
        mlConsoleLog('returned image array = ' + app.images);
        imageDisplayReset();
    }
}

function searchForImageHave(searchString) {
    if (_.trim(searchString).length === 0) {
        getAllImages();
        imageDisplayReset();
    } else {
        app.images = _.sortBy(_.uniq(_.map(_.filter(allVerses, function (verse) {
            if (verse && verse.scripture) {
                var textArray = mlWords(verse.scripture.toLowerCase()),
                    searchArray = mlWords(searchString.toLowerCase());

                return (_.intersection(textArray, searchArray).length > 0);
            } else {
                return false;
            }
        }), 'picture_id')));
        mlConsoleLog('returned image array = ' + app.images);
        imageDisplayReset();
    }
}

function searchForImageFirstWord(searchString) {
    if (_.trim(searchString).length === 0) {
        getAllImages();
        imageDisplayReset();
    } else {
        app.images = _.sortBy(_.uniq(_.map(_.filter(allVerses, function (verse) {
            if (verse && verse.scripture) {
                var text = _.trim(verse.scripture.toLowerCase()),
                    search = searchString.toLowerCase();
                return (text.indexOf(search) === 0);
            } else {
                return -1;
            }


        }), 'picture_id')));
        imageDisplayReset();
    }
}


function setImageIndexNext() {
    if (app.imageEnd >= app.imageMax) {
        app.imageEnd = -1;
    }
    app.imageStart = app.imageEnd + 1;
    setAppImageStart();
    app.imageEnd = app.imageStart + app.imageInc;
    if (app.imageEnd > app.imageMax) {
        app.imageEnd = app.imageMax;
    }

    if (app.imageEnd > app.imageMax) {
        setImageIndexEnd();
    }
}

function setImageIndexPrev() {
    if (app.imageStart <= 1) {
        app.imageStart = app.imageMax + 1;
    }
    setAppImageStart();
    app.imageEnd = app.imageStart - 1;

    app.imageStart = app.imageEnd - app.imageInc;
    setAppImageStart();
}

function setImageIndexEnd() {
    app.imageStart = app.imageMax - app.imageInc;
    setAppImageStart();
    app.imageEnd = app.imageMax;
}

function setAppImageStart() {
    if (app.imageStart < 0) {
        app.imageStart = 0;
    }
}

function setImageIndexVerseImage() {
    if (!app.editVerse) {
        app.editVerse = _.cloneDeep(app.verse);
    }
    app.imageStart = _.findIndex(app.images, function (imageId) {
        return imageId === app.editVerse.picture_id;
    });
    setAppImageStart();
    app.imageEnd = app.imageStart + app.imageInc;
    if (app.imageEnd > app.imageMax) {
        setImageIndexEnd();
    }
}

function setImageIndexes(action) {

    if (action == 'start') {
        app.imageStart = 0;
        app.imageEnd = app.imageStart + app.imageInc;
    } else if (action === 'next') {
        setImageIndexNext();
    } else if (action === 'prev') {
        setImageIndexPrev();
    } else if (action === 'end') {
        setImageIndexEnd();
    } else if (action === 'verseImage') {
        setImageIndexVerseImage();
    }

    mlConsoleLog('setImageIndexes - start: ' + app.imageStart + ', end: ' + app.imageEnd + ', inc ' + app.imageInc);

}

function displayImages() {
    if (app.images.length >= app.imageInc) {
        setImageIndexes('next');
        renderImages(app.imageStart, app.imageEnd);
    }
}

function displayImagesStart() {
    if (app.images.length >= app.imageInc) {
        setImageIndexes('start');
        setAppImageStart();
        // imageEnd is the last image's index, and renderImages() stops before its end
        renderImages(app.imageStart, app.imageEnd + 1, '#memLokImages');
    }
}

function displayForward() {
    if (!app.displayImagesForward) {
        app.displayImagesForward = true;
        displayImages();
    }
    displayImages();
}

// Shows what the card will hold on the Preview and Save page
function renderCardSummary() {
    var verse = app.editVerse;
    var template = Handlebars.compile($("#card-summary-template").html());
    var version = mlConstants.bgversions[parseInt(verse.bible_id)];
    $('#cardSummary').empty().html(template({
        hasImage: parseInt(verse.picture_id) > 0,
        hasSecondImage: parseInt(verse.secondImage) > 0,
        cardReference: generateReference(verse) + (version ? ' (' + version + ')' : ''),
        cardTopic: verse.topic,
        cardHint: _.trim(verse.hint)
    }));
    ['HTMLNoImageChosen', 'HTMLReference', 'HTMLTopicField', 'HTMLVerseHintField'].forEach(function (name) {
        $('#cardSummary .' + name).html(HTMLProperties[name]);
    });
}

function previewAndSave() {

//	app.editVerse.picture_id = app.selectedImage;
    if (app.editVerse.picture_id >= 0) {
        app.editVerse.hint = $('#hintInput').val();
        renderCardSummary();
        mlShowPage('previewAndSave');
    } else {
        BootstrapDialog.show({
            title: 'NO IMAGE CHOSEN',
            message: 'You have not chosen an image.',
            buttons: [{
                label: 'OK',
                action: function (dialogItself) {
                    dialogItself.close();
                },
                cssClass: 'ui-btn-dialog-small btn-outline-memlok aleft'
            }],
            closable: false, // <-- Default value is false
            draggable: true // <-- Default value is false


        });
    }
    iosDeviceFixes();
}

function displayPrevImages() {
    setImageIndexes('prev');
    setAppImageStart();
    renderImages(app.imageStart, app.imageEnd);
}
