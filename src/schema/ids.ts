/** `ADR-<scope>-<NNNNN>`: scope lowercase kebab-case, five digits (ADR-shared-00003). */
export const ADR_ID = /^ADR-([a-z][a-z0-9]*(?:-[a-z0-9]+)*)-(\d{5})$/;
/** An ADR ID inside running text. */
export const ADR_ID_IN_TEXT = /(?<![A-Za-z0-9-])ADR-[a-z][a-z0-9]*(?:-[a-z0-9]+)*-\d{5}(?![0-9])/g;
/** `<scope>-<NNNNN>-<slug>.md` */
export const ADR_FILE = /^([a-z][a-z0-9]*(?:-[a-z0-9]+)*)-(\d{5})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
/** Capability names (ADR-shared-00022). */
export const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
/** `BHV-<capability>-<NNN>` (ADR-shared-00034): the capability is everything before the last, three-digit segment. */
export const BHV_ID = /^BHV-([a-z0-9]+(?:-[a-z0-9]+)*)-((?!000)[0-9]{3})$/;
/** A behaviour ID inside running text, delimited by characters other than letters, digits and `_`. */
export const BHV_ID_IN_TEXT = /\bBHV-([a-z0-9]+(?:-[a-z0-9]+)*)-([0-9]{3})\b/g;
