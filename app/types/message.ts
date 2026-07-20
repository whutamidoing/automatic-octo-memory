export default interface Message {
  id: number;
  conversation: number;
  senderId: string;
  sender: {
    userName: string;
    profileImg: string;
  };
  content: string;
  createdAt: Date;
  replies: Message[];
}
