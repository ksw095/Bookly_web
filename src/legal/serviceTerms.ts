/** Adapted from the eight numbered clauses of the original iOS Bookly TermsViewController
 * GitHub: https://github.com/ksw095/Bookly/blob/main/Bookly/ViewControllers/AccountViewController.swift
 * Adaptations describe this React/Express/PostgreSQL web application, not Firebase.
 * For course/demo disclosure, not a lawyer-reviewed public privacy policy.
 */
export const serviceTerms = [
 {heading:'제1조 목적', content:'본 약관은 Bookly 웹 서비스에서 제공하는 도서 검색, 서재 관리, 독서 기록 기능의 이용 조건과 절차를 안내하기 위한 것입니다.'},
 {heading:'제2조 서비스 내용', content:'Bookly는 사용자가 위시리스트, 독서 중인 책, 완독한 책을 기록하고 관리할 수 있도록 돕는 개인 독서 기록 서비스입니다. 도서 검색 및 추천에 필요한 도서 정보는 외부 도서 검색 API를 통해 제공될 수 있습니다.'},
 {heading:'제3조 계정 관리', content:'사용자는 이메일과 비밀번호로 웹 서비스 계정을 생성하고 로그인할 수 있습니다. 본인의 계정 정보를 안전하게 관리해야 하며 타인에게 계정을 공유하지 않아야 합니다. 비밀번호 변경 시 기존 로그인 세션은 무효화될 수 있습니다.'},
 {heading:'제4조 데이터 저장', content:'회원 이메일, 비밀번호 해시, 계정 식별 정보 및 개인 서재·독서 기록은 서비스 제공을 위해 AWS RDS PostgreSQL 데이터베이스에 저장됩니다. Bookly는 해당 기록을 개인 독서 기록 서비스 제공과 관리 목적에 한해 처리합니다.'},
 {heading:'제5조 회원 탈퇴', content:'사용자는 내 계정 화면에서 회원 탈퇴를 요청할 수 있습니다. 탈퇴 요청이 완료되면 연결된 계정과 독서 기록의 삭제를 처리합니다. 법령에 따른 보존 의무 또는 백업 처리 등은 별도 정책 검토가 필요한 사항입니다.'},
 {heading:'제6조 비밀번호 변경', content:'사용자는 현재 비밀번호를 입력하고 새 비밀번호를 설정하여 변경할 수 있습니다.'},
 {heading:'제7조 개인정보 안내', content:'Bookly는 서비스 제공을 위해 이메일, 계정 식별 정보 및 독서 기록 정보를 사용합니다. 이 정보는 사용자 식별, 로그인, 개인 서재 관리 및 독서 기록 제공에 사용됩니다. 비밀번호 원문 대신 해시를 저장하며 사용자는 로그인 후 자신의 기록을 조회·수정·삭제할 수 있습니다.'},
 {heading:'제8조 기타', content:'본 약관은 서비스 기능 및 버전 변경에 따라 수정될 수 있습니다. 본 웹앱의 현재 시연 환경이 HTTP를 사용하는 경우 네트워크 통신은 암호화되지 않으므로 실제 사용하는 비밀번호를 재사용하지 마세요. 외부 공개 운영 전 HTTPS 적용과 보안·개인정보 관련 검토가 필요합니다.'}
] as const;
