import styles from './styles.module.css';

interface Props {
    href: string;
    children: React.ReactNode;
}

function DocsLink(props: Props) {
    const {
        href,
        children,
    } = props;

    return (
        <a
            className={styles.docsLink}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
        >
            {children}
        </a>
    );
}

export default DocsLink;
