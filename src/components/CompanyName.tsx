import type { Role } from '@/data/resume';
import styles from './CompanyName.module.css';

/**
 * A company's name, with its note ("Acquired") set after it as a drawing label: smaller, mono,
 * and lighter, so the name keeps its weight. Reads as "Provenance (Acquired)" as plain text.
 * Where only a string will do (attributes, <option>), use companyName() from the data instead.
 */
export function CompanyName({ role }: { role: Role }) {
  return (
    <>
      {role.company}
      {role.companyNote && (
        <>
          {' '}
          <span className={styles.note}>({role.companyNote})</span>
        </>
      )}
    </>
  );
}
