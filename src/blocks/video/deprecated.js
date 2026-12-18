import metadata from './block.json';
import Save from './save';

const { posterImage, ...legacyAttributes } = metadata.attributes;

// Save markup before the embed facade: YouTube/Vimeo iframes always
// rendered a real src, even with an overlay or Lazy Load on.
const LegacySave = ( props ) => Save( { ...props, legacyEmbed: true } );

const deprecated = [
	{
		attributes: metadata.attributes,
		supports: metadata.supports,
		save: LegacySave,
	},
	{
		// @deprecated string `poster` — migrated to media object `posterImage`.
		attributes: {
			...legacyAttributes,
			poster: {
				type: 'string',
			},
		},
		supports: metadata.supports,
		isEligible( attributes ) {
			return (
				typeof attributes?.poster === 'string' &&
				attributes.poster !== '' &&
				! attributes?.posterImage?.url
			);
		},
		migrate( attributes ) {
			const { poster, ...rest } = attributes;
			return {
				...rest,
				posterImage: {
					url: poster,
					type: 'image',
				},
			};
		},
		save: LegacySave,
	},
];

export default deprecated;
