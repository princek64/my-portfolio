/** Facts for search engines, as text for a <script>. "<" is escaped so nothing in it can end the script early. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
