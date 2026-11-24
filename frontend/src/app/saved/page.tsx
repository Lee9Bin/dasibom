import {getRegions} from "@/lib/api";
import {SavedCourses} from "@/components/saved-courses";
import {SavedList} from "@/components/saved-list";
export const metadata={title:"저장한 여행"};
export default async function Saved(){const regions=await getRegions();return <main id="main" className="wrap page-main"><p className="eyebrow">PLACES TO REMEMBER</p><h1 className="page-title">언젠가의 여행을 담아.</h1><p className="page-description">마음이 먼저 다녀온 동네, 천천히 꺼내보세요.</p><SavedCourses regions={regions??[]}/>{regions?<SavedList regions={regions}/>:<div className="empty-inline">지역 정보를 불러오지 못했어요. 저장한 일정은 위에서 열 수 있고, 저장한 지역 목록도 브라우저에 보관되어 있습니다. 잠시 후 새로고침해 주세요.</div>}</main>;}
