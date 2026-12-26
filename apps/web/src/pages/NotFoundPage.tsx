import { Link } from 'react-router';
import { buttonStyles } from '../components/button-styles';
import { Notice } from '../components/Notice';

export function NotFoundPage() {
  return (
    <Notice
      isPage
      title="This page doesn’t exist"
      text="The link is wrong, or the page was removed."
    >
      <Link to="/memes" className={buttonStyles.primary}>
        See the memes
      </Link>
    </Notice>
  );
}
