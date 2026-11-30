/**
 * Created with JetBrains WebStorm.
 * User: delmarhager
 * Date: 12/7/13
 * Time: 6:10 PM
 * To change this template use File | Settings | File Templates.
 */


function hideImage1 (image) {
	$('#'+image+'img1').addClass('d-none');
	$('#'+image+'img2').removeClass('d-none');

}
function hideImage2 (image) {
	$('#'+image+'img2').addClass('d-none');
	$('#'+image+'img1').removeClass('d-none');
}
function hideImage1a (image) {
	$('#'+image+'img1a').addClass('d-none');
	$('#'+image+'img2a').removeClass('d-none');

}
function hideImage2a (image) {
	$('#'+image+'img2a').addClass('d-none');
	$('#'+image+'img1a').removeClass('d-none');
}

var mldisplay = {

	displayFlow: [displayVersePicture, displayVerseText],
	viewPos: 0,
	reviewListPos: 0,
	initVerseDisplay: true,
	reviewVerseFlowPos: 0,
	reviewVerseFlow: []
};

function getNewPictureId(pictureId, id) {
	var newPictureId = pictureId;
	var whichPic;
	if (parseInt(id) < 1000000) {
		app.userPreferences.images = app.userPreferences.images || [];

		if (!whichPic) {
			newPictureId = _.result(_.find(verseImages, function (picture) {
				return picture.id === id.toString();
			}), "picture_id");
			if (newPictureId === undefined) {
				newPictureId = pictureId.toString();
			}
		}
	}
	return newPictureId;
}

function getReviewNewPictureId(pictureId, id) {
	var newPictureId = pictureId;
	if (!id) {
		newPictureId = pictureId;
	} else {

		newPictureId = _.result(_.find(verseImages, function (picture) {
			return picture.id === (pictureId.toString() || null);
		}), "picture_id");
		if (newPictureId === undefined) {
			newPictureId = pictureId;
		}
	}
	return newPictureId;
}

function imageSource(pictureId, id, review) {
	var newPictureId = id;
	if (review) {
		newPictureId = getReviewNewPictureId(pictureId, id);
	} else {
		newPictureId = getNewPictureId(pictureId, id);
	}
	var imageSrc = 'img/' + pictureId + '.webp';

	if (pictureId >= mlConstants.userImagesStartingIndex) {
		if (!app.userImages[parseInt(pictureId)] ) {
			memlokServer.getImage(parseInt(pictureId), function (image) {
                if (pictureId < 2000000) {
                    imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
                } else {
                    imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
                }
			})
		} else {
            if (pictureId < 2000000) {
                imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
            } else {
                imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
            }
			return imageSrc;
		}
	} else {
		return imageSrc;
	}
}
function imageSourcea(pictureId, id, review) {
	var newPictureId = id;
	if (review) {
		newPictureId = getReviewNewPictureId(pictureId, id);
	} else {
		newPictureId = getNewPictureId(pictureId, id);
	}
	var imageSrc = 'imga/' + pictureId + '.webp';

    if (pictureId >= mlConstants.userImagesStartingIndex) {
        if (!app.userImages[parseInt(pictureId)] ) {
            memlokServer.getImage(parseInt(pictureId), function (image) {
                if (pictureId < 2000000) {
                    imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
                } else {
                    imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
                }
            })
        } else {
            if (pictureId < 2000000) {
                imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
            } else {
                imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
            }
            return imageSrc;
        }
    } else {
        return imageSrc;
    }
}


function imageSourceReview(pictureId, id, review) {
	var newPictureId = pictureId;
	var imageSrc = 'img/' + newPictureId + '.webp';

	if (pictureId >= mlConstants.userVersesStartingIndex) {
		if (!app.userImages[parseInt(pictureId)] ) {
			memlokServer.getImage(parseInt(pictureId), function (image) {
                if (pictureId < 2000000) {
                    imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
                } else {
                    imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
                }
                app.imageSrc = imageSrc;
                return imageSrc;
			})
		} else {
            if (pictureId < 2000000) {
                imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
            } else {
                imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
            }
			return imageSrc;
		}
	} else {
		return imageSrc;
	}
}


function imageSourceReview2(pictureId, id, review) {

	var newPictureId = getReviewNewPictureId(pictureId, id);
	var imageSrc = 'img/' + newPictureId + '.webp';

	if (pictureId >= mlConstants.userVersesStartingIndex) {
		if (!app.userImages[parseInt(pictureId)]) {
			memlokServer.getImage(parseInt(pictureId), function (image) {
                if (pictureId < 2000000) {
                    imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
                } else {
                    imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
                }
				memlokServer.syncToServer(app.userPreferences);
			})
		} else {
            if (pictureId < 2000000) {
                imageSrc = 'data:image/png;base64,' + app.userImages[parseInt(pictureId)];
            } else {
                imageSrc = 'data:image/webp;base64,' + app.userImages[parseInt(pictureId)];
            }
			return imageSrc;
		}
	} else {
		return imageSrc;
	}

}

function setupVersePages(verse) {
	if (app.flipStatus === true) {
		$('#personalNoteForm').addClass('collapse');
	} else {
		$('#personalNoteForm').removeClass('collapse');
	}
//	flipCardInPlace();
    iosDeviceFixes();
	renderTextCardDisplay(verse);
	renderImageCardDisplay(verse);
    if (app.os === 'android') {
        $('#screenShot').addClass('ml-5a');
        $('#screenShot').removeClass('ml-5o');
    } else {
        $('#screenShot').addClass('ml-5o');
        $('#screenShot').removeClass('ml-5a');
    }

}

function setupVersePagesExt(verse, startStatus) {
	app.flipStatus = startStatus || true;
	renderTextCardDisplay(verse);
	renderImageCardDisplay(verse);
}

function displayVersePicture(transition) {
	if ($('#imageReviewPage')) {
		$("#cardImage").show();
		$("#cardText").hide();
		app.flipStatus = !app.flipStatus;
		removeReviewMsg();
	}


}

function displayVerseText(transition) {
//	displayHelps();
	mlShowPage('reviewText', transition);
	checkValidReviewPos();
	if (mldisplay.reviewVerseFlow[mldisplay.reviewVerseFlowPos].last) {

		updateReviewDates();
		memlokServer.action({
				action: 'dailyReviewFinished'
			}
		);
	}
}

function displayHelps() {

		$('.manSaysGroup').show();


		$('.currentTopic').show();


}
