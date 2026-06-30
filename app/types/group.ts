export default interface Group {
  id: number | undefined;
  groupName: string | null | undefined;
  description: string | null | undefined;
  groupImg: string | null | undefined;
  bannerImg: string | null | undefined;
  groupThemes: string[];
  populationCount: number;
  isFollowed: boolean;
  isAdmin: boolean;
  posts: { id: number };
  groupMembers: {
    id: string;
    userName: string;
    profileImg: string;
  };
}
