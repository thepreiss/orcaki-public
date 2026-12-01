import React from 'react';
import styles from './Table.module.css';

export const Table: React.FC<React.TableHTMLAttributes<HTMLTableElement>> = ({ className = '', ...props }) => (
  <div className={styles.tableWrapper}>
    <table className={`${styles.table} ${className}`} {...props} />
  </div>
);

export const Thead: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = (props) => (
  <thead className={styles.thead} {...props} />
);

export const Tbody: React.FC<React.HTMLAttributes<HTMLTableSectionElement>> = (props) => (
  <tbody className={styles.tbody} {...props} />
);

export const Tr: React.FC<React.HTMLAttributes<HTMLTableRowElement>> = (props) => (
  <tr className={styles.tr} {...props} />
);

export const Th: React.FC<React.ThHTMLAttributes<HTMLTableCellElement>> = (props) => (
  <th className={styles.th} {...props} />
);

export const Td: React.FC<React.TdHTMLAttributes<HTMLTableCellElement>> = (props) => (
  <td className={styles.td} {...props} />
);
