// Bloqueur de pubs YouTube pour pmms.
//
// pmms lit YouTube dans une iframe. Ce script surveille ces iframes et, dès
// qu'une pub vidéo démarre : il coupe le son, accélère la pub, clique sur
// « Ignorer » si le bouton est là et avance la pub jusqu'à la fin. Il masque
// aussi les bannières de pub affichées par-dessus la vidéo.
//
// Il ne marche que si la page peut lire le contenu de l'iframe YouTube. C'est
// le cas dans les navigateurs de FiveM/RedM (pmms s'en sert déjà pour ses
// filtres audio), mais pas dans un navigateur normal.
(function () {
	'use strict';

	// Fréquence de vérification, en millisecondes.
	var checkInterval = 250;

	// Boutons « Ignorer l'annonce » (YouTube change parfois leur nom).
	var skipButtons = [
		'.ytp-skip-ad-button',
		'.ytp-ad-skip-button',
		'.ytp-ad-skip-button-modern',
		'.ytp-ad-skip-button-slot button'
	].join(',');

	// Éléments de pub à masquer.
	var hiddenElements = [
		'.video-ads',
		'.ytp-ad-module',
		'.ytp-ad-overlay-container',
		'.ytp-ad-overlay-slot',
		'.ytp-ad-image-overlay',
		'.ytp-ad-text-overlay',
		'.ytp-ad-player-overlay',
		'.ytp-ad-player-overlay-layout'
	].join(',');

	function getYouTubeDocuments() {
		var docs = [];
		var frames = document.getElementsByTagName('iframe');

		for (var i = 0; i < frames.length; i++) {
			if ((frames[i].src || '').indexOf('youtube') === -1) {
				continue;
			}

			try {
				var doc = frames[i].contentWindow.document;

				if (doc && doc.body) {
					docs.push(doc);
				}
			} catch (e) {
				// Le navigateur refuse l'accès à l'iframe : impossible d'agir dessus.
			}
		}

		return docs;
	}

	function hideAdElements(doc) {
		if (doc.getElementById('pmms-adblock-style')) {
			return;
		}

		var style = doc.createElement('style');
		style.id = 'pmms-adblock-style';
		style.textContent = hiddenElements + ' { display: none !important; }';
		(doc.head || doc.documentElement).appendChild(style);
	}

	function skipAd(doc) {
		var moviePlayer = doc.querySelector('.html5-video-player');
		var video = doc.querySelector('video.html5-main-video');

		if (!moviePlayer || !video) {
			return;
		}

		hideAdElements(doc);

		var adShowing = moviePlayer.classList.contains('ad-showing') || moviePlayer.classList.contains('ad-interrupting');

		if (adShowing) {
			// On retient l'état d'avant la pub pour le remettre après.
			if (!video.pmmsAdblock) {
				video.pmmsAdblock = {
					muted: video.muted,
					playbackRate: video.playbackRate
				};
			}

			video.muted = true;
			video.playbackRate = 16;

			var button = doc.querySelector(skipButtons);

			if (button) {
				button.click();
			}

			if (isFinite(video.duration) && video.duration > 0 && video.currentTime < video.duration - 0.5) {
				video.currentTime = video.duration;
			}
		} else if (video.pmmsAdblock) {
			// La pub est finie : on remet le son et la vitesse d'avant.
			video.muted = video.pmmsAdblock.muted;
			video.playbackRate = video.pmmsAdblock.playbackRate;
			video.pmmsAdblock = null;
		}
	}

	setInterval(function () {
		var docs = getYouTubeDocuments();

		for (var i = 0; i < docs.length; i++) {
			try {
				skipAd(docs[i]);
			} catch (e) {
				// YouTube a peut-être changé sa page : on réessaie au prochain passage.
			}
		}
	}, checkInterval);
})();
