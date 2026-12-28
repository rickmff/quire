import "@cloudflare/kumo/styles/standalone";
import { Sidebar, useSidebar, DropdownMenu, Breadcrumbs } from "@cloudflare/kumo";
import {
  HouseIcon,
  GlobeIcon,
  GearIcon,
  ShieldCheckIcon,
  ChartBarIcon,
  DatabaseIcon,
  CodeIcon,
  LockIcon,
  CubeIcon,
  BellIcon,
  CaretUpDownIcon,
  CheckIcon,
  StackIcon,
  StackSimpleIcon,
  UserIcon,
  ArrowsLeftRightIcon,
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  ClockCounterClockwiseIcon,
  FileMagnifyingGlassIcon,
  ChartPieIcon,
} from "@phosphor-icons/react";
import { Fragment, useState } from "react";
function DemoContainer({ children }) {
  return (
    <div className="relative h-[540px] w-full overflow-hidden rounded-lg border border-kumo-line bg-kumo-base">
      {children}
    </div>
  );
}
function DemoMain({ children }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-base text-kumo-subtle">
      {children ?? "Main content area"}
    </main>
  );
}
function DemoSidebarFooter({ children }) {
  return <Sidebar.Footer className="!px-[11px]">{children}</Sidebar.Footer>;
}
DemoSidebarFooter.displayName = "Sidebar.Footer";
var accounts = [
  { id: "1", name: "Company", icon: CubeIcon },
  { id: "2", name: "Personal", icon: StackIcon },
  { id: "3", name: "Staging", icon: StackSimpleIcon },
];
function AccountSwitcher() {
  const [active, setActive] = useState(accounts[0]);
  return (
    <DropdownMenu>
      <DropdownMenu.Trigger
        render={
          <button
            type="button"
            className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-kumo-default transition-[padding] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) outline-none hover:bg-kumo-tint focus-visible:ring-1 focus-visible:ring-kumo-line"
          >
            <active.icon className="size-4 shrink-0 text-kumo-brand" weight="duotone" />
            <span className="flex min-w-0 flex-1 items-center overflow-hidden text-left">{active.name}</span>
            <span className="w-4 shrink-0 overflow-hidden transition-[width] duration-(--sidebar-animation-duration) ease-(--sidebar-easing) group-data-[state=collapsed]/sidebar:w-0">
              <CaretUpDownIcon className="size-4 text-kumo-subtle" />
            </span>
          </button>
        }
      />
      <DropdownMenu.Content className="w-(--anchor-width)">
        {accounts.map((account) => (
          <DropdownMenu.Item key={account.id} className="cursor-pointer gap-2" onClick={() => setActive(account)}>
            <account.icon className="size-4 text-kumo-brand" weight="duotone" />
            {account.name}
            {account.id === active.id && <CheckIcon className="ml-auto size-4" />}
          </DropdownMenu.Item>
        ))}
      </DropdownMenu.Content>
    </DropdownMenu>
  );
}
function SidebarFullDemo() {
  const [surface, setSurface] = useState("account");
  return (
    <DemoContainer>
      <Sidebar.Provider contained defaultOpen peekable className="h-full min-h-0!">
        <Sidebar>
          <Sidebar.Header>
            <AccountSwitcher />
          </Sidebar.Header>
          <Sidebar.SlidingViews activeKey={surface} direction={surface === "domain" ? "left" : "right"}>
            <Sidebar.SlidingView value="account">
              <Sidebar.Content>
                <Sidebar.Group>
                  <Sidebar.Menu>
                    <Sidebar.MenuButton
                      icon={MagnifyingGlassIcon}
                      tooltip="Search"
                      className="mb-3 ring ring-kumo-line transition-[margin] duration-(--sidebar-animation-duration) group-data-[state=collapsed]/sidebar:mb-0 group-data-[state=collapsed]/sidebar:ring-transparent"
                    >
                      Quick search&hellip;
                    </Sidebar.MenuButton>
                  </Sidebar.Menu>
                </Sidebar.Group>
                <Sidebar.Group>
                  <Sidebar.Menu>
                    <Sidebar.MenuButton icon={HouseIcon} active>
                      Home
                    </Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={ChartBarIcon}>Analytics & Logs</Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={GlobeIcon} onClick={() => setSurface("domain")}>
                      Domains
                    </Sidebar.MenuButton>
                  </Sidebar.Menu>
                </Sidebar.Group>

                <Sidebar.Group>
                  <Sidebar.GroupLabel>Build</Sidebar.GroupLabel>
                  <Sidebar.Menu>
                    <Sidebar.MenuItem>
                      <Sidebar.Collapsible defaultOpen>
                        <Sidebar.CollapsibleTrigger
                          render={
                            <Sidebar.MenuButton icon={CodeIcon}>
                              Compute
                              <Sidebar.MenuChevron />
                            </Sidebar.MenuButton>
                          }
                        />
                        <Sidebar.CollapsibleContent>
                          <Sidebar.MenuSub>
                            <Sidebar.MenuSubItem>
                              <Sidebar.Collapsible>
                                <Sidebar.CollapsibleTrigger
                                  render={
                                    <Sidebar.MenuSubButton>
                                      Workers & Pages
                                      <Sidebar.MenuChevron />
                                    </Sidebar.MenuSubButton>
                                  }
                                />
                                <Sidebar.CollapsibleContent>
                                  <Sidebar.MenuSub>
                                    <Sidebar.MenuSubButton>Overview</Sidebar.MenuSubButton>
                                    <Sidebar.MenuSubButton>Workers</Sidebar.MenuSubButton>
                                    <Sidebar.MenuSubButton>Pages</Sidebar.MenuSubButton>
                                  </Sidebar.MenuSub>
                                </Sidebar.CollapsibleContent>
                              </Sidebar.Collapsible>
                            </Sidebar.MenuSubItem>
                            <Sidebar.MenuSubButton>Durable Objects</Sidebar.MenuSubButton>
                            <Sidebar.MenuSubButton>
                              Containers
                              <Sidebar.MenuBadge>Beta</Sidebar.MenuBadge>
                            </Sidebar.MenuSubButton>
                          </Sidebar.MenuSub>
                        </Sidebar.CollapsibleContent>
                      </Sidebar.Collapsible>
                    </Sidebar.MenuItem>
                    <Sidebar.MenuButton icon={DatabaseIcon}>Storage</Sidebar.MenuButton>
                  </Sidebar.Menu>
                </Sidebar.Group>

                <Sidebar.Group>
                  <Sidebar.GroupLabel>Protect & Connect</Sidebar.GroupLabel>
                  <Sidebar.Menu>
                    <Sidebar.MenuButton icon={ShieldCheckIcon}>Security</Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={LockIcon}>
                      Zero Trust
                      <Sidebar.MenuBadge>Beta</Sidebar.MenuBadge>
                    </Sidebar.MenuButton>
                  </Sidebar.Menu>
                </Sidebar.Group>
              </Sidebar.Content>
            </Sidebar.SlidingView>

            <Sidebar.SlidingView value="domain">
              <Sidebar.Content>
                <Sidebar.Group>
                  <Sidebar.Menu>
                    <Sidebar.MenuButton icon={ArrowLeftIcon} onClick={() => setSurface("account")}>
                      Back
                    </Sidebar.MenuButton>
                  </Sidebar.Menu>
                </Sidebar.Group>
                <Sidebar.Group>
                  <Sidebar.GroupLabel>example.com</Sidebar.GroupLabel>
                  <Sidebar.Menu>
                    <Sidebar.MenuButton icon={GlobeIcon} active>
                      Overview
                    </Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={ShieldCheckIcon}>Security</Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={LockIcon}>SSL/TLS</Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={ChartBarIcon}>Analytics</Sidebar.MenuButton>
                    <Sidebar.MenuButton icon={DatabaseIcon}>Caching</Sidebar.MenuButton>
                  </Sidebar.Menu>
                </Sidebar.Group>
              </Sidebar.Content>
            </Sidebar.SlidingView>
          </Sidebar.SlidingViews>

          <DemoSidebarFooter>
            <Sidebar.Trigger />
          </DemoSidebarFooter>
        </Sidebar>
        <DemoMain />
      </Sidebar.Provider>
    </DemoContainer>
  );
}
document.documentElement.dataset.mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
export default SidebarFullDemo;
