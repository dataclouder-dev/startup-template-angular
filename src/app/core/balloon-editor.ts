import {
  Autoformat,
  BalloonEditor as BalloonEditorBase,
  BlockQuote,
  BlockToolbar,
  Bold,
  Essentials,
  Heading,
  Image,
  ImageCaption,
  ImageStyle,
  ImageToolbar,
  Indent,
  Italic,
  Link,
  List,
  MediaEmbed,
  Paragraph,
  PasteFromOffice,
  Table,
  TableToolbar,
  TextTransformation,
} from 'ckeditor5';

/** Editor used by the HTML lessons, loaded on demand so it stays out of the initial bundle. */
export default class BalloonEditor extends BalloonEditorBase {
  static override builtinPlugins = [
    Autoformat,
    BlockQuote,
    BlockToolbar,
    Bold,
    Essentials,
    Heading,
    Image,
    ImageCaption,
    ImageStyle,
    ImageToolbar,
    Indent,
    Italic,
    Link,
    List,
    MediaEmbed,
    Paragraph,
    PasteFromOffice,
    Table,
    TableToolbar,
    TextTransformation,
  ];

  static override defaultConfig = {
    licenseKey: 'GPL',
    blockToolbar: ['heading', '|', 'bulletedList', 'numberedList', '|', 'outdent', 'indent', '|', 'blockQuote', 'insertTable', 'mediaEmbed', '|', 'undo', 'redo'],
    toolbar: ['bold', 'italic', 'link'],
    image: { toolbar: ['imageStyle:inline', 'imageStyle:block', 'imageStyle:side', '|', 'toggleImageCaption', 'imageTextAlternative'] },
    table: { contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'] },
    language: 'en',
  };
}

// The stylesheet is its own file (see `styles` in angular.json), fetched only with the editor.
if (!document.getElementById('ckeditor-styles')) {
  const link = document.createElement('link');
  link.id = 'ckeditor-styles';
  link.rel = 'stylesheet';
  link.href = 'ckeditor.css';
  document.head.appendChild(link);
}
