import metadata from './block.json';
import Save from './save';

const { posterImage, ...legacyAttributes } = metadata.attributes;

/**
 * @deprecated string `poster` — migrated to media object `posterImage`.
 */
// Save markup before the overlay poster fix: overlay only rendered with a
// chosen image, used exactly as stored (ytimg thumbnails kept baked-in bars).
const LegacySave = ( props ) => Save( { ...props, legacyOverlay: true } );

const deprecated = [
	{
		attributes: metadata.attributes,
		supports: metadata.supports,
		save: LegacySave,
	},
	{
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
