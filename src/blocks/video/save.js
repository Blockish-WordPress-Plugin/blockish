import { useBlockProps } from '@wordpress/block-editor';
import {
	getVideoEmbedUrl,
	isAnyVideoSuggestion,
	getPosterUrl,
} from './utils';

export default function Save( { attributes, legacyEmbed = false } ) {
	const blockProps = useBlockProps.save( {
		className: 'blockish-video-wrapper',
	} );
	const sourceType = attributes?.sourceType?.value || 'youtube';
	const isSelfHosted = sourceType === 'selfHosted';
	const playOnMobile = attributes?.playOnMobile !== false;
	let controlsEnabled = 1;
	if ( sourceType !== 'vimeo' ) {
		controlsEnabled = attributes?.controls ? 1 : 0;
	}

	let embedSourceUrl = attributes?.youtubeUrl;
	if ( sourceType === 'vimeo' ) {
		embedSourceUrl = attributes?.vimeoUrl;
	}

	const embedUrl = getVideoEmbedUrl( embedSourceUrl, {
		start: attributes?.startTime || 0,
		end: attributes?.endTime || 0,
		autoplay: attributes?.autoplay ? 1 : 0,
		mute: attributes?.muted ? 1 : 0,
		loop: attributes?.loop ? 1 : 0,
		controls: controlsEnabled,
		privacyMode: attributes?.privacyMode ? 1 : 0,
		playsInline: playOnMobile ? 1 : 0,
		captions: attributes?.captions ? 1 : 0,
		suggestedVideos: isAnyVideoSuggestion( attributes?.suggestedVideos )
			? 1
			: 0,
	} );

	const selfHostedUrl =
		attributes?.selfHostedVideo?.url || attributes?.selfHostedUrl;
	// A self-hosted source can't use loading="lazy", so the URL is held in a
	// data attribute and view.js swaps it in once the player nears the viewport.
	const lazySelfHosted = isSelfHosted && !! attributes?.lazyLoad;
	const overlayImageUrl = attributes?.overlayImage?.url;
	const posterUrl = getPosterUrl( attributes );
	const shouldShowOverlay =
		!! attributes?.showOverlay &&
		!! overlayImageUrl &&
		! attributes?.autoplay;
	// Facade: with an overlay (click to play) or Lazy Load on, the embed
	// player must not load on page load. Hold the URL in a data attribute
	// and let view.js set src on overlay click, or near the viewport for
	// lazy embeds without an overlay. Autoplay embeds load immediately.
	const deferEmbed =
		! legacyEmbed &&
		! isSelfHosted &&
		! attributes?.autoplay &&
		( shouldShowOverlay || !! attributes?.lazyLoad );
	const lazyEmbed = deferEmbed && ! shouldShowOverlay;

	function renderOverlay() {
		if ( ! shouldShowOverlay ) {
			return null;
		}

		return (
			<button
				type="button"
				className="blockish-video-overlay"
				style={ { backgroundImage: `url(${ overlayImageUrl })` } }
				aria-label="Play video"
				data-blockish-video-overlay="true"
			>
				{ attributes?.showOverlayPlayIcon && (
					<span
						className="blockish-video-overlay-play-icon"
						aria-hidden="true"
					/>
				) }
			</button>
		);
	}

	return (
		<figure { ...blockProps }>
			<div
				className={ `blockish-video-player${
					attributes?.videoAspectRatio?.value === 'auto'
						? ' is-aspect-auto'
						: ''
				}` }
			>
				{ isSelfHosted
					? selfHostedUrl && (
							<video
								className="blockish-video"
								src={
									lazySelfHosted ? undefined : selfHostedUrl
								}
								data-blockish-video-src={
									lazySelfHosted ? selfHostedUrl : undefined
								}
								data-blockish-video-preload={
									lazySelfHosted
										? attributes?.preload || 'metadata'
										: undefined
								}
								controls={ attributes?.controls ?? true }
								autoPlay={ !! attributes?.autoplay }
								loop={ !! attributes?.loop }
								muted={ !! attributes?.muted }
								preload={
									lazySelfHosted
										? 'none'
										: attributes?.preload || 'metadata'
								}
								playsInline={ playOnMobile }
								poster={ posterUrl }
							/>
					  )
					: embedUrl && (
							<iframe
								className="blockish-video blockish-video-iframe"
								src={ deferEmbed ? undefined : embedUrl }
								data-blockish-video-embed-src={
									deferEmbed ? embedUrl : undefined
								}
								data-blockish-video-lazy={
									lazyEmbed ? 'true' : undefined
								}
								title="Embedded video"
								allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
								allowFullScreen
								loading={
									attributes?.lazyLoad ? 'lazy' : undefined
								}
								referrerPolicy={
									attributes?.privacyMode
										? 'strict-origin-when-cross-origin'
										: undefined
								}
							/>
					  ) }
				{ renderOverlay() }
			</div>
		</figure>
	);
}
