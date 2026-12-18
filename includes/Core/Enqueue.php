<?php
namespace Blockish\Core;

defined('ABSPATH') || exit;

use Blockish\Traits\SingletonTrait;

class Enqueue {

    use SingletonTrait;

    /**
     * Constructor.
     * Hooks into WordPress actions to enqueue assets for block editor.
     */
    private function __construct() {
        add_action('enqueue_block_editor_assets', array($this, 'enqueue_block_editor_assets'));
        add_action('enqueue_block_assets', array($this, 'enqueue_block_assets'));
        add_filter('block_type_metadata', array($this, 'enqueue_global_assets'), 10);
        add_filter('wp_theme_json_data_theme', array($this, 'font_display_swap'));
        add_filter('wp_theme_json_data_user', array($this, 'font_display_swap'));
        add_filter('wp_theme_json_data_default', array($this, 'font_display_swap'));
        add_filter('style_loader_src', array($this, 'google_fonts_display_swap'), 20);
    }

    /**
     * Default every theme.json @font-face to font-display: swap.
     *
     * WordPress prints font-display: fallback when a fontFace declares no
     * fontDisplay (WP_Font_Face default), which hides text briefly and
     * fails the PageSpeed font-display audit. Only fills in faces that
     * declare no fontDisplay of their own.
     *
     * @param \WP_Theme_JSON_Data $theme_json Theme JSON data object.
     * @return \WP_Theme_JSON_Data
     */
    public function font_display_swap($theme_json) {
        $data = $theme_json->get_data();
        if (!empty($data['settings']['typography']['fontFamilies']) && is_array($data['settings']['typography']['fontFamilies'])) {
            // fontFamilies is keyed by origin (default/theme/custom), each
            // holding a list of families with their fontFace variations.
            foreach ($data['settings']['typography']['fontFamilies'] as $origin => $families) {
                if (!is_array($families)) {
                    continue;
                }
                foreach ($families as $i => $family) {
                    if (empty($family['fontFace']) || !is_array($family['fontFace'])) {
                        continue;
                    }
                    foreach ($family['fontFace'] as $j => $face) {
                        if (empty($face['fontDisplay'])) {
                            $data['settings']['typography']['fontFamilies'][$origin][$i]['fontFace'][$j]['fontDisplay'] = 'swap';
                        }
                    }
                }
            }
            $theme_json->update_with($data);
        }
        return $theme_json;
    }

    /**
     * Ask Google Fonts for display=swap when a stylesheet URL omits it.
     *
     * @param string $src Stylesheet URL.
     * @return string
     */
    public function google_fonts_display_swap($src) {
        if (is_string($src) && false !== strpos($src, 'fonts.googleapis.com') && false === strpos($src, 'display=')) {
            $src .= (false === strpos($src, '?') ? '?' : '&') . 'display=swap';
        }
        return $src;
    }

    /**
     * Enqueue block editor assets.
     * Calls the reusable method to register and enqueue the block editor script.
     *
     * @return void
     */
    public function enqueue_block_editor_assets() {
        $this->enqueue_wp_code_editor_assets();

        $this->register_and_enqueue_script(
            'blockish-components',
            BLOCKISH_URL . 'build/components/index.js',
            BLOCKISH_DIR . 'build/components/index.asset.php'
        );

        $this->register_and_enqueue_style(
            'blockish-components',
            BLOCKISH_URL . 'build/components/index.css',
            BLOCKISH_VERSION
        );

        wp_localize_script(
            'blockish-components',
            'blockishComponentsUtils',
            array(
                'isDev' => defined('SCRIPT_DEBUG') && SCRIPT_DEBUG
            )
        );

        $this->register_and_enqueue_script(
            'blockish-controls',
            BLOCKISH_URL . 'build/controls/index.js',
            BLOCKISH_DIR . 'build/controls/index.asset.php'
        );

        $this->register_and_enqueue_script(
            'blockish-helpers',
            BLOCKISH_URL . 'build/helpers/index.js',
            BLOCKISH_DIR . 'build/helpers/index.asset.php'
        );

        $this->register_and_enqueue_script(
            'blockish-global',
            BLOCKISH_URL . 'build/global/index.js',
            BLOCKISH_DIR . 'build/global/index.asset.php'
        );

        $this->register_and_enqueue_style(
            'blockish-global',
            BLOCKISH_URL . 'build/global/index.css',
            BLOCKISH_VERSION
        );

        wp_localize_script(
            'blockish-global',
            'blockishGlobalData',
            array(
                'dashboardUrl'              => admin_url( 'admin.php?page=blockish-dashboard' ),
                'addonsUrl'                 => admin_url( 'admin.php?page=blockish-dashboard&route=addons' ),
                'globalThemeOverrideLevel'  => ThemeOverride::get_global_level(),
            )
        );

        if ( ! $this->is_form_editor() ) {
            $this->enqueue_template_library();
        }
    }

    /**
     * Template library is for pages/posts/site editor — not the Forms CPT canvas.
     */
    private function is_form_editor() {
        $screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
        if ( $screen && ! empty( $screen->post_type ) && 'blockish_form' === $screen->post_type ) {
            return true;
        }
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only editor screen detection.
        if ( isset( $_GET['post_type'] ) && 'blockish_form' === sanitize_key( wp_unslash( $_GET['post_type'] ) ) ) {
            return true;
        }
        // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Read-only editor screen detection.
        $post_id = isset( $_GET['post'] ) ? absint( $_GET['post'] ) : 0;
        if ( $post_id && 'blockish_form' === get_post_type( $post_id ) ) {
            return true;
        }
        return false;
    }

    private function enqueue_template_library() {
        $this->register_and_enqueue_script(
            'blockish-template-library',
            BLOCKISH_URL . 'build/template-library/index.js',
            BLOCKISH_DIR . 'build/template-library/index.asset.php'
        );
        
        $this->register_and_enqueue_style(
            'blockish-template-library',
            BLOCKISH_URL . 'build/template-library/style-index.css',
            BLOCKISH_VERSION
        );

        $library_url = BLOCKISH_TEMPLATE_LIBRARY_URL;
        $library_token = BLOCKISH_TEMPLATE_LIBRARY_TOKEN;

        $pro_installed = \Blockish\Config\Freemius::get_instance()->is_pro_installed();
        $pro_licensed  = \Blockish\Config\Freemius::get_instance()->has_active_pro_license();

        wp_localize_script(
            'blockish-template-library',
            'blockishTemplateLibraryData',
            array(
                'token'     => $library_token,
                'url'       => rtrim( $library_url, '/' ),
                'addonsUrl' => admin_url( 'admin.php?page=blockish-dashboard' ),
                'packages'  => array(
                    'pro' => array(
                        'label'            => __( 'Pro', 'blockish' ),
                        'aliases'          => array( 'pro', 'blockish-pro', 'forms', 'dynamicity', 'animation' ),
                        'installed'        => $pro_installed,
                        'licensed'         => $pro_licensed,
                        'requires_license' => true,
                    ),
                ),
            )
        );
    }

    /**
     * Enqueue WordPress code editor assets for Blockish editor controls.
     *
     * @return void
     */
    private function enqueue_wp_code_editor_assets() {
        $settings = wp_enqueue_code_editor(
            array(
                'type' => 'text/css',
            )
        );

        if (false === $settings) {
            return;
        }

        wp_enqueue_script('code-editor');
        wp_enqueue_style('code-editor');
    }

    /**
     * Enqueue block assets.
     * Calls the reusable method to register and enqueue the block script.
     */
    public function enqueue_block_assets() {
        wp_register_style(
            'blockish-global',
            BLOCKISH_URL . 'build/global/style-index.css',
            array(),
            BLOCKISH_VERSION
        );
    }

    public function enqueue_global_assets($metadata) {
        if (!isset($metadata['name']) || !str_contains($metadata['name'], 'blockish')) return $metadata;

        if (!isset($metadata['style'])) {
            $metadata['style'] = ['blockish-global'];
        }elseif(is_array($metadata['style'])){
            $metadata['style'] = array_merge($metadata['style'], array('blockish-global'));
        }else{
            $metadata['style'] = array('blockish-global', $metadata['style']);
        }
        return $metadata;
    }

    /**
     * Register and enqueue a script.
     * This method registers and enqueues a script based on asset file information.
     *
     * @param string $handle Script handle.
     * @param string $src Script URL.
     * @param string $asset_file Path to the asset file containing dependencies and version.
     * @param bool $in_footer Whether to enqueue the script in the footer.
     *
     * @return void
     */
    private function register_and_enqueue_script($handle, $src, $asset_file, $in_footer = true) {
        if (file_exists($asset_file)) {
            $asset_data = include $asset_file;
            
            wp_register_script(
                $handle,
                $src,
                isset($asset_data['dependencies']) ? $asset_data['dependencies'] : array(),
                isset($asset_data['version']) ? $asset_data['version'] : false,
                $in_footer
            );

            wp_enqueue_script($handle);
        }
    }

    /**
     * Register and enqueue a style.
     * This method registers and enqueues a style file.
     *
     * @param string $handle Style handle.
     * @param string $src Style URL.
     * @param string|null $version Style version.
     *
     * @return void
     */
    private function register_and_enqueue_style($handle, $src, $version = null) {
        wp_register_style($handle, $src, array(), $version);
        wp_enqueue_style($handle);
    }
}
