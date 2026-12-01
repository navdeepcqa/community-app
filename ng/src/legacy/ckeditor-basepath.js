// CKEditor 4 is bundled into the global scripts (slice S0b), so it cannot find its own <script> tag to work out
// where its plugins, skins and language files live. They are served at the same URL as the Bower build.
window.CKEDITOR_BASEPATH = 'bower_components/ckeditor/';
