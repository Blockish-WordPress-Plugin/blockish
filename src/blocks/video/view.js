const LAZY_SELECTOR = 'video.blockish-video[data-blockish-video-src]';
const LAZY_EMBED_SELECTOR =
	'iframe.blockish-video-iframe[data-blockish-video-embed-src][data-blockish-video-lazy="true"]';
const LAZY_ROOT_MARGIN = '200px 0px';

const ensureAutoplay = ( iframe ) => {
	try {
		const source =
			iframe.dataset.blockishVideoEmbedSrc || iframe.src;
		const url = new URL( source, window.location.origin );
		url.searchParams.set( 'autoplay', '1' );
		if ( ! url.searchParams.has( 'playsinline' ) ) {
			url.searchParams.set( 'playsinline', '1' );
		}
		delete iframe.dataset.blockishVideoEmbedSrc;
		delete iframe.dataset.blockishVideoLazy;
		iframe.src = url.toString();
	} catch {
		// no-op: keep existing source if URL parsing fails
	}
};

/**
 * Attaches the deferred source to a lazy self-hosted video. Safe to call more
 * than once — the data attribute is removed on the first pass.
 */
const hydrateLazyVideo = ( video ) => {
	if ( ! video ) {
		return;
	}

	const source = video.dataset.blockishVideoSrc;
	if ( ! source ) {
		return;
	}

	delete video.dataset.blockishVideoSrc;

	video.preload = video.dataset.blockishVideoPreload || 'metadata';
	delete video.dataset.blockishVideoPreload;

	// Setting src runs the media load algorithm on its own; calling load() here
	// would abort a play() started right after (the overlay click path).
	video.src = source;
};

/**
 * Attaches the deferred embed URL to a lazy YouTube/Vimeo iframe (no
 * overlay). Safe to call more than once.
 */
const hydrateLazyEmbed = ( iframe ) => {
	const source = iframe?.dataset.blockishVideoEmbedSrc;
	if ( ! source ) {
		return;
	}
	delete iframe.dataset.blockishVideoEmbedSrc;
	delete iframe.dataset.blockishVideoLazy;
	iframe.src = source;
};

const observeLazyVideos = () => {
	const videos = document.querySelectorAll( LAZY_SELECTOR );
	const embeds = document.querySelectorAll( LAZY_EMBED_SELECTOR );
	if ( ! videos.length && ! embeds.length ) {
		return;
	}

	if ( ! ( 'IntersectionObserver' in window ) ) {
		videos.forEach( hydrateLazyVideo );
		embeds.forEach( hydrateLazyEmbed );
		return;
	}

	const observer = new IntersectionObserver(
		( entries ) => {
			entries.forEach( ( entry ) => {
				if ( ! entry.isIntersecting ) {
					return;
				}

				observer.unobserve( entry.target );
				if ( entry.target.tagName === 'IFRAME' ) {
					hydrateLazyEmbed( entry.target );
				} else {
					hydrateLazyVideo( entry.target );
				}
			} );
		},
		{ rootMargin: LAZY_ROOT_MARGIN }
	);

	videos.forEach( ( video ) => observer.observe( video ) );
	embeds.forEach( ( iframe ) => observer.observe( iframe ) );
};

const hideOverlayAndPlay = ( overlay ) => {
	const player = overlay.closest( '.blockish-video-player' );
	if ( ! player ) {
		return;
	}

	overlay.classList.add( 'is-hidden' );

	const video = player.querySelector( 'video.blockish-video' );
	if ( video ) {
		hydrateLazyVideo( video );
		video.play()?.catch( () => {} );
		return;
	}

	const iframe = player.querySelector( 'iframe.blockish-video-iframe' );
	if ( iframe ) {
		ensureAutoplay( iframe );
	}
};

document.addEventListener( 'click', ( event ) => {
	const overlay = event.target.closest(
		'[data-blockish-video-overlay="true"]'
	);
	if ( ! overlay ) {
		return;
	}

	hideOverlayAndPlay( overlay );
} );

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', observeLazyVideos );
} else {
	observeLazyVideos();
}
