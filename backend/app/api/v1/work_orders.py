from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, PageParams, get_current_user, get_db, page_params, require_roles
from app.core.pagination import build_meta
from app.core.schemas import Envelope, ListEnvelope
from app.db.enums import PriorityLevel, UserRole, WorkStatus

from app.schemas.verification import ReturnWorkOrderRequest, VerificationResponse, VerifyRequest
from app.schemas.work_order import WorkOrderCreateRequest, WorkOrderResponse, WorkOrderUpdateRequest
from app.services.verification_service import VerificationService
from app.services.work_order_service import WorkOrderService

router = APIRouter(tags=["work-orders"])


@router.post(
    "/assignments/{assignment_id}/work-orders",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[WorkOrderResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def create_work_order(
    assignment_id: int,
    body: WorkOrderCreateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await WorkOrderService(db).create_work_order(assignment_id=assignment_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.get("/work-orders/dashboard-summary")
@router.get("/work-orders/summary")
async def get_work_order_dashboard_summary(
    current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await WorkOrderService(db).get_dashboard_summary(requester=current_user)
    return Envelope(data=data)


@router.get("/work-orders/operational-templates")
async def get_operational_templates(
    complaintId: int | None = Query(None),
    issueTypeId: int | None = Query(None),
    categoryId: int | None = Query(None),
    departmentId: int | None = Query(None),
    departmentName: str | None = Query(None),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await WorkOrderService(db).get_operational_templates(
        complaint_id=complaintId,
        issue_type_id=issueTypeId,
        category_id=categoryId,
        department_id=departmentId,
        department_name=departmentName,
    )
    return Envelope(data=data)





@router.get("/work-orders/{work_order_id}", response_model=Envelope[WorkOrderResponse])
async def get_work_order(
    work_order_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await WorkOrderService(db).get(work_order_id=work_order_id, requester=current_user)
    return Envelope(data=data)


@router.get("/work-orders", response_model=ListEnvelope[WorkOrderResponse])
async def list_work_orders(
    params: PageParams = Depends(page_params),
    execution_provider_id: int | None = Query(default=None, alias="executionProviderId"),
    work_status: WorkStatus | None = Query(default=None, alias="workStatus"),
    status: WorkStatus | None = Query(default=None, alias="status"),
    priority: PriorityLevel | None = Query(default=None),
    search: str | None = Query(default=None),
    overdue: bool | None = None,
    sla_status: str | None = Query(default=None, alias="slaStatus"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    final_status = work_status or status
    final_overdue = overdue
    if sla_status == "OVERDUE":
        final_overdue = True
    elif sla_status == "WITHIN_SLA":
        final_overdue = False

    items, total = await WorkOrderService(db).list_work_orders(
        requester=current_user,
        params=params,
        execution_provider_id=execution_provider_id,
        work_status=final_status,
        overdue=final_overdue,
        priority=priority,
        search=search,
    )
    return ListEnvelope(data=items, meta=build_meta(params=params, total_items=total))




@router.patch(
    "/work-orders/{work_order_id}",
    response_model=Envelope[WorkOrderResponse],
    dependencies=[Depends(require_roles(UserRole.EXECUTION_PROVIDER))],
)
async def update_work_order(
    work_order_id: int,
    body: WorkOrderUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await WorkOrderService(db).update_work_order(work_order_id=work_order_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post(
    "/work-orders/{work_order_id}/completion-proof",
    status_code=status.HTTP_201_CREATED,
    response_model=Envelope[VerificationResponse],
    dependencies=[Depends(require_roles(UserRole.EXECUTION_PROVIDER))],
)
async def submit_completion_proof(
    work_order_id: int,
    after_file: UploadFile = File(...),
    remarks: str | None = Form(default=None),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content = await after_file.read()
    data = await VerificationService(db).submit_completion_proof(
        work_order_id=work_order_id,
        requester=current_user,
        filename=after_file.filename or "proof",
        content=content,
        content_type=after_file.content_type or "application/octet-stream",
        remarks=remarks,
    )
    return Envelope(data=data)


@router.get("/work-orders/{work_order_id}/verification", response_model=Envelope[VerificationResponse])
async def get_verification(
    work_order_id: int, current_user: CurrentUser = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    data = await VerificationService(db).get_verification(work_order_id=work_order_id, requester=current_user)
    return Envelope(data=data)


@router.post(
    "/work-orders/{work_order_id}/verify",
    response_model=Envelope[VerificationResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def verify_work_order(
    work_order_id: int,
    body: VerifyRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await VerificationService(db).verify(work_order_id=work_order_id, requester=current_user, body=body)
    return Envelope(data=data)


@router.post(
    "/work-orders/{work_order_id}/return",
    response_model=Envelope[VerificationResponse],
    dependencies=[Depends(require_roles(UserRole.DEPARTMENT_OFFICER))],
)
async def return_work_order(
    work_order_id: int,
    body: ReturnWorkOrderRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    data = await VerificationService(db).return_work_order(work_order_id=work_order_id, requester=current_user, body=body)
    return Envelope(data=data)
