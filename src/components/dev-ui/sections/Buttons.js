import Button from "@/ui-components/buttons/Button";
import IconButton from "@/ui-components/buttons/IconButton";
import Section, { Demo } from "../Section";
import styles from "../devUi.module.css";

const VARIANTS = [
  ["Primary", "primary", "Save"],
  ["Secondary", "secondary", "Export"],
  ["Ghost", "ghost", "Cancel"],
  ["Soft", "soft", "Message"],
  ["Destructive", "destructive", "Refund"],
];

export default function Buttons() {
  return (
    <Section id="buttons" title="Buttons" refs="Admin p.1 · shape follows the portal">
      <Demo label="Variants × states" wide>
        <div className={styles.stateGrid}>
          <span />
          <span className={styles.stateHead}>Default</span>
          <span className={styles.stateHead}>Hover</span>
          <span className={styles.stateHead}>Disabled</span>
          <span className={styles.stateHead}>Loading</span>
          {VARIANTS.map(([name, v, text]) => [
            <span key={`${v}-l`} className={styles.stateLabel}>{name}</span>,
            <Button key={`${v}-d`} size="sm" variant={v}>{text}</Button>,
            <Button key={`${v}-h`} size="sm" variant={v} forceState="hover">{text}</Button>,
            <Button key={`${v}-x`} size="sm" variant={v} disabled>{text}</Button>,
            <Button key={`${v}-o`} size="sm" variant={v} loading>{text}</Button>,
          ])}
        </div>
      </Demo>
      <Demo label="Sizes, icons, icon buttons">
        <div className={styles.row}>
          <Button size="xs">Small</Button>
          <Button size="sm" iconLeft="plus">Create</Button>
          <Button iconLeft="download" variant="secondary">Export CSV</Button>
          <Button size="lg" icon="arrow">Book consultation</Button>
        </div>
        <div className={styles.row}>
          <IconButton icon="more" label="More" />
          <IconButton icon="pencil" label="Edit" />
          <IconButton icon="plus" label="Add" filled />
          <IconButton icon="trash" label="Delete" disabled />
        </div>
      </Demo>
    </Section>
  );
}
