/**
 * Created by delmarhager on 9/9/15.
 */

$(document).bind("mobileinit", function(){
//	$.mobile.hashListeningEnabled = false;
});

jQuery(document).ready(function() {
	jQuery('input').keypress(function(e) {
		var code = (e.keyCode ? e.keyCode : e.which);
		if ( (code==13) || (code==10))
		{
			jQuery(this).blur();
			return false;
		}
	});
});
